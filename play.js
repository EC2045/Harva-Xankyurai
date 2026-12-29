'use strict';

const onlineDialog = $('onlineDialog');
const inviteCode = new URL(location.href).searchParams.get('room');
let onlineToken = '';
let onlineRoom = null;
let onlineConnected = false;
let onlineBusy = false;
let pollTimer;
let polling = false;
let previousMode = 'cpu';

function showOnline() {
  if (location.hostname.endsWith('.github.io')) {
    location.assign('https://hx.tasrva.xyz/?online=1');
    return;
  }
  if (!onlineDialog.open) onlineDialog.showModal();
}

function canPlayOnline() {
  return onlineConnected && !onlineBusy && onlineRoom?.phase === 'playing' &&
    onlineRoom.active === onlineRoom.you;
}

function onlineTurnLabel() {
  if (!onlineRoom || onlineRoom.phase === 'waiting') {
    return onlineRoom?.seats.length === 2 ? '対局枠を待っています' : '対戦相手を待っています';
  }
  if (onlineRoom.phase === 'closed') return '対局終了';
  return sideName(state.turn) + 'の手番 · ' +
    (!onlineConnected ? '再接続中' : onlineRoom.active === onlineRoom.you ? 'あなた' : '相手');
}

function setText(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}

async function onlineRequest(path, body, token = onlineToken) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('api/' + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(7000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || (path !== 'leave' && !data.room)) {
    const error = new Error(data.error || 'オンライン対戦に接続できません。');
    error.status = response.status;
    throw error;
  }
  return data;
}

function saveOnlineToken(token) {
  onlineToken = token;
  try {
    if (token) sessionStorage.setItem('hx-room', token);
    else sessionStorage.removeItem('hx-room');
  } catch {}
}

function renderRoom() {
  const room = onlineRoom;
  if (room && room.phase !== 'closed' && !room.state.winner && !room.draw) {
    $('lessonOpen').target = '_blank';
  } else {
    $('lessonOpen').removeAttribute('target');
  }
  $('onlineLobby').hidden = !!room;
  $('onlineRoom').hidden = !room;
  $('matchBanner').hidden = !room;
  for (const button of onlineDialog.querySelectorAll('form button, #matchFind, #leaveMatch')) {
    button.disabled = onlineBusy;
  }
  if (!room) return;
  const you = room.seats[room.you];
  const title = room.locked ? '鍵付きルーム ' + room.code : '公開マッチング';
  let status;
  if (!onlineConnected) status = '接続が切れました。再接続中…';
  else if (room.phase === 'waiting') {
    status = room.seats.length === 2
      ? '2人そろいました。対局枠が空き次第、自動で始まります。'
      : '対戦相手を待っています（1 / 2）';
  } else if (room.closed) status = room.closed;
  else if (room.state.winner) status = sideName(room.state.winner) + 'の勝利';
  else if (room.draw) status = '引き分け';
  else status = 'あなたは' + you.label + ' · ' + (room.active === room.you ? 'あなたの手番' : '相手の手番');
  setText('matchTitle', title);
  setText('matchStatus', status);
  setText('roomHeading', title + ' · ' + status);
  $('inviteRow').hidden = !room.locked || room.phase !== 'waiting' || room.seats.length === 2;
  for (let i = 0; i < 2; i++) {
    const seat = room.seats[i];
    const label = i === 0 ? '白' : '黒';
    const description = seat ? (i === room.you ? 'あなた' : seat.online ? '対戦相手' : '相手の再接続待ち') : '空席';
    const row = $('roomSeats').children[i] || $('roomSeats').appendChild(document.createElement('li'));
    const text = label + ' · ' + description;
    if (row.textContent !== text) row.textContent = text;
    row.classList.toggle('current-seat', i === room.active);
  }
}

function receiveOnlineRoom(room) {
  const before = onlineRoom;
  const wasConnected = onlineConnected;
  if (before && (room.moves.length < before.moves.length ||
      (before.phase === 'closed' && room.phase !== 'closed'))) return;
  const entering = mode !== 'online';
  if (entering) {
    previousMode = mode;
    $('mode').value = 'online';
    resetGame();
  }
  onlineRoom = room;
  onlineConnected = true;
  const positionChanged = entering || room.moves.length !== before?.moves.length;
  if (positionChanged) {
    cleanDrag();
    state = room.state;
    last = room.moves.at(-1) || null;
    log = room.moves.map(move => sideName(move.turn) + ' ' + names[Math.abs(move.piece)] + ' ' +
      coord(move.from) + ' → ' + coord(move.to) + (move.take ? ' × ' + names[Math.abs(move.take)] : ''));
    selected = -1;
    legal = [];
    pending = null;
    if (before && last && room.moves.length === before.moves.length + 1) {
      animateMove(last, last.take, last.piece);
    } else {
      clearAnimation();
      syncPieces();
    }
    paintNkant();
  }
  if (room.phase === 'closed' && before?.phase !== 'closed') {
    cleanDrag();
    selected = -1;
    legal = [];
    pending = null;
  }
  drawReason = room.draw;
  gameOver = !!(room.state.winner || room.draw);
  if (positionChanged || room.phase !== before?.phase || !wasConnected) updateUI();
  if ((entering || before?.phase === 'waiting') && room.phase === 'playing' && onlineDialog.open) {
    onlineDialog.close();
  }
  renderRoom();
}

function resetOnline(message) {
  clearTimeout(pollTimer);
  saveOnlineToken('');
  onlineRoom = null;
  onlineConnected = false;
  if (mode === 'online') {
    $('mode').value = previousMode;
    resetGame();
  }
  renderRoom();
  if (message) {
    setText('onlineNotice', message);
    showOnline();
  }
}

function queuePoll(delay = 1400) {
  clearTimeout(pollTimer);
  if (onlineToken) pollTimer = setTimeout(pollRoom, delay);
}

async function pollRoom() {
  const token = onlineToken;
  if (!token || polling || onlineBusy) return queuePoll();
  polling = true;
  try {
    const { room } = await onlineRequest('room', undefined, token);
    if (token === onlineToken) receiveOnlineRoom(room);
  } catch (error) {
    if (token !== onlineToken) return;
    if (error.status === 404) resetOnline(error.message);
    else {
      onlineConnected = false;
      renderRoom();
      if (onlineRoom) updateUI();
      else setText('onlineNotice', '保存したルームに再接続しています。');
    }
  } finally {
    polling = false;
    queuePoll();
  }
}

async function enterOnline(path, body) {
  if (onlineBusy || onlineRoom) return;
  onlineBusy = true;
  renderRoom();
  setText('onlineNotice', '接続しています…');
  try {
    const { token, room } = await onlineRequest(path, body, '');
    saveOnlineToken(token);
    receiveOnlineRoom(room);
    $('createRoom').reset();
    $('joinRoom').reset();
    if (inviteCode) {
      const url = new URL(location.href);
      url.searchParams.delete('room');
      history.replaceState(null, '', url);
    }
    setText('onlineNotice', '');
    queuePoll();
  } catch (error) {
    setText('onlineNotice', error.message || '接続できませんでした。');
  } finally {
    onlineBusy = false;
    renderRoom();
    updateUI();
  }
}

async function submitOnlineMove(move) {
  if (!canPlayOnline()) return;
  onlineBusy = true;
  selected = -1;
  legal = [];
  pending = null;
  updateUI();
  try {
    const { room } = await onlineRequest('move', { from: move.from, to: move.to, ply: onlineRoom.moves.length });
    receiveOnlineRoom(room);
  } catch (error) {
    tell(error.message || '指し手を送信できませんでした。');
  } finally {
    onlineBusy = false;
    updateUI();
    queuePoll(0);
  }
}

$('onlineOpen').onclick = showOnline;
$('matchRoom').onclick = showOnline;
$('matchFind').onclick = () => enterOnline('match', {});
$('createRoom').onsubmit = event => {
  event.preventDefault();
  enterOnline('create', { key: $('createKey').value });
};
$('joinRoom').onsubmit = event => {
  event.preventDefault();
  enterOnline('join', { code: $('joinCode').value, key: $('joinKey').value });
};
$('returnBoard').onclick = () => onlineDialog.close();
$('copyInvite').onclick = async () => {
  if (!onlineRoom) return;
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('room', onlineRoom.code);
  try {
    await navigator.clipboard.writeText(url.href);
    setText('onlineNotice', '招待リンクをコピーしました。');
  } catch {
    setText('onlineNotice', 'ルーム番号 ' + onlineRoom.code + ' を相手に伝えてください。');
  }
};
$('leaveMatch').onclick = async () => {
  if (onlineBusy || !onlineRoom) return;
  onlineBusy = true;
  renderRoom();
  try {
    await onlineRequest('leave', {});
    resetOnline('ルームから退出しました。');
  } catch (error) {
    if (error.status === 404) resetOnline(error.message);
    else setText('onlineNotice', error.message || '接続を確認してから、もう一度お試しください。');
  } finally {
    onlineBusy = false;
    renderRoom();
  }
};
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => $(button.dataset.close).close();
}
if (!location.hostname.endsWith('.github.io')) {
  if (inviteCode && /^[0-9A-Fa-f]{8}$/.test(inviteCode)) {
    $('joinCode').value = inviteCode.toUpperCase();
    showOnline();
    $('joinKey').focus();
  } else {
    try { saveOnlineToken(sessionStorage.getItem('hx-room') || ''); } catch {}
    if (onlineToken) queuePoll(0);
    if (new URL(location.href).searchParams.has('online')) showOnline();
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && onlineToken) queuePoll(0);
  });
}
