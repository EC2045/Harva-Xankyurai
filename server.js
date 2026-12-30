'use strict';

const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { initial, movesFrom, apply, posKey, drawMessage } = require('./rules');

const ROOT = __dirname;
const WAIT_TIMEOUT = 45_000;
const GAME_TIMEOUT = 120_000;
const ROOM_LIMIT = 256;
const ACTIVE_LIMIT = 4;
const assets = new Map([
  ['/i18n.js', ['i18n.js', 'text/javascript']],
  ['/lang/ja.lang', ['lang/ja.lang', 'text/plain']],
  ['/lang/en.lang', ['lang/en.lang', 'text/plain']],
  ['/lang/ar.lang', ['lang/ar.lang', 'text/plain']],
  ['/lang/zh-Hans.lang', ['lang/zh-Hans.lang', 'text/plain']],
  ['/lang/zh-Hant.lang', ['lang/zh-Hant.lang', 'text/plain']],
  ['/lang/ko.lang', ['lang/ko.lang', 'text/plain']],
  ['/lang/es.lang', ['lang/es.lang', 'text/plain']],
  ['/lang/eo.lang', ['lang/eo.lang', 'text/plain']],
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/share.png', ['share.png', 'image/png']],
  ['/rules.js', ['rules.js', 'text/javascript']],
  ['/assets/three.min.js', ['assets/three.min.js', 'text/javascript']],
  ['/assets/pieces-3d.js', ['assets/pieces-3d.js', 'text/javascript']],
  ['/play.js', ['play.js', 'text/javascript']],
  ['/play.css', ['play.css', 'text/css']],
  ['/lessons/', ['lessons/index.html', 'text/html']],
  ['/lessons/index.html', ['lessons/index.html', 'text/html']],
  ['/lessons/share.png', ['lessons/share.png', 'image/png']],
  ['/lessons/course.css', ['lessons/course.css', 'text/css']],
  ['/lessons/course.js', ['lessons/course.js', 'text/javascript']],
  ['/lessons/board-3d.js', ['lessons/board-3d.js', 'text/javascript']],
]);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readBody(req) {
  if (req.headers['content-type'] !== 'application/json') {
    throw new RequestError(415, 'リクエストの形式が無効です。');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 2048) {
      req.resume();
      throw new RequestError(413, '入力が長すぎます。');
    }
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {}
  throw new RequestError(400, '入力を確認してください。');
}

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function createGameServer({ trustProxy = false, now = Date.now } = {}) {
  const rooms = new Map();
  const sessions = new Map();
  const limits = new Map();
  const secret = randomBytes(32);
  const keyDigest = key => createHmac('sha256', secret).update(key).digest();
  let readySequence = 0;

  function isActive(room) {
    return room.started && !room.closed && !room.state.winner && !room.draw;
  }

  function advanceQueue() {
    const all = [...rooms.values()];
    const active = all.filter(isActive).length;
    const ready = all.filter(room => !room.started && room.players.length === 2);
    ready.sort((a, b) => a.ready - b.ready);
    for (const room of ready.slice(0, ACTIVE_LIMIT - active)) room.started = true;
  }

  function removePlayer(room, player) {
    sessions.delete(player.token);
    room.players.splice(room.players.indexOf(player), 1);
  }

  function sweep() {
    const time = now();
    for (const room of rooms.values()) {
      if (!room.started) {
        for (const player of [...room.players]) {
          if (time - player.seen > WAIT_TIMEOUT) removePlayer(room, player);
        }
      } else if (isActive(room)) {
        if (room.players.some(player => time - player.seen > GAME_TIMEOUT)) {
          room.closed = '接続が途切れたため、対局を終了しました。';
        }
      }

      const hasPlayers = room.players.some(player => time - player.seen <= GAME_TIMEOUT);
      if (!hasPlayers || !room.players.length) {
        for (const player of [...room.players]) removePlayer(room, player);
        rooms.delete(room.code);
      }
    }
    advanceQueue();
    for (const [key, limit] of limits) if (limit.until <= time) limits.delete(key);
  }

  function limitRequests(req, type, max) {
    const ip = (trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress;
    const key = type + ':' + ip;
    if (limits.size >= 4096 && !limits.has(key)) {
      throw new RequestError(429, 'しばらく待ってからお試しください。');
    }
    const limit = limits.get(key) || { count: 0, until: now() + 60_000 };
    limits.set(key, limit);
    if (++limit.count > max) throw new RequestError(429, 'しばらく待ってからお試しください。');
  }

  function createRoom(key) {
    if (rooms.size >= ROOM_LIMIT) throw new RequestError(503, '満室です。時間をおいてお試しください。');
    let code;
    do {
      code = randomBytes(4).toString('hex').toUpperCase();
    } while (rooms.has(code));
    const state = initial();
    const room = {
      code, key, state, ready: 0, players: [], started: false, closed: '',
      log: [], draw: '', repetitions: new Map([[posKey(state), 1]]),
    };
    rooms.set(code, room);
    return room;
  }

  function enter(room) {
    const player = { token: randomBytes(32).toString('hex'), seen: now() };
    room.players.push(player);
    sessions.set(player.token, { room, player });
    if (room.players.length === 2) {
      room.ready = ++readySequence;
      advanceQueue();
    }
    return { token: player.token, room: snapshot(room, player) };
  }

  function activePlayer(room) {
    return room.players[room.state.turn === 1 ? 0 : 1];
  }

  function snapshot(room, player) {
    return {
      code: room.code,
      locked: Boolean(room.key),
      phase: room.closed ? 'closed' : room.started ? 'playing' : 'waiting',
      closed: room.closed,
      seats: room.players.map((member, i) => ({
        label: i === 0 ? '白' : '黒',
        online: sessions.has(member.token) && now() - member.seen < 15_000,
      })),
      you: room.players.indexOf(player),
      active: isActive(room)
        ? room.players.indexOf(activePlayer(room)) : -1,
      state: room.state,
      moves: room.log,
      draw: room.draw,
    };
  }

  async function api(req, path) {
    const method = req.method;
    if (method === 'POST' && ['/api/match', '/api/create', '/api/join'].includes(path)) {
      limitRequests(req, 'entry', 32);
      const data = await readBody(req);
      if (path === '/api/join') {
        const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '';
        const room = rooms.get(code);
        const key = typeof data.key === 'string' && data.key.length <= 64 ? data.key : '';
        if (!room?.key || !timingSafeEqual(room.key, keyDigest(key))) {
          throw new RequestError(404, 'ルーム番号と合言葉を確認してください。');
        }
        if (room.players.length === 2) throw new RequestError(409, 'このルームにはすでに2人います。');
        return enter(room);
      }
      if (path === '/api/create') {
        if (typeof data.key !== 'string' || data.key.trim().length < 6 || data.key.length > 64) {
          throw new RequestError(400, '合言葉は6〜64文字で設定してください。');
        }
        return enter(createRoom(keyDigest(data.key)));
      }
      const room = [...rooms.values()].find(room => !room.key && !room.started && room.players.length < 2);
      return enter(room || createRoom(null));
    }

    if (!(path === '/api/room' && method === 'GET') &&
        !(method === 'POST' && ['/api/move', '/api/leave'].includes(path))) {
      throw new RequestError(404, 'ページが見つかりません。');
    }
    const data = method === 'POST' ? await readBody(req) : null;
    const token = req.headers.authorization?.slice('Bearer '.length);
    const session = req.headers.authorization?.startsWith('Bearer ') && sessions.get(token);
    if (!session) throw new RequestError(404, 'ルームの有効期限が切れました。');
    const { room, player } = session;
    player.seen = now();
    if (path === '/api/leave') {
      if (!room.started) removePlayer(room, player);
      else {
        sessions.delete(token);
        if (isActive(room)) {
          room.closed = 'プレイヤーが退出したため、対局を終了しました。';
        }
      }
      advanceQueue();
      return {};
    }
    if (path === '/api/move') {
      if (!room.started || room.closed || room.state.winner || room.draw || activePlayer(room) !== player ||
          data.ply !== room.log.length) throw new RequestError(409, '現在はあなたの手番ではありません。');
      const move = Number.isInteger(data.from) && Number.isInteger(data.to) &&
        movesFrom(room.state, data.from).find(move => move.to === data.to);
      if (!move) throw new RequestError(400, 'そのマスには移動できません。');
      const { turn, b } = room.state;
      room.state = apply(room.state, move);
      room.log.push({ ...move, turn, piece: b[move.from] });
      const key = posKey(room.state);
      const count = (room.repetitions.get(key) || 0) + 1;
      room.repetitions.set(key, count);
      room.draw = drawMessage(room.state, count);
      advanceQueue();
    }
    return { room: snapshot(room, player) };
  }

  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    try {
      const path = req.url.split('?')[0];
      if (path.startsWith('/api/')) {
        sweep();
        limitRequests(req, 'api', 650);
        return send(res, 200, await api(req, path));
      }
      if (path === '/lessons' && ['GET', 'HEAD'].includes(req.method)) {
        res.writeHead(308, { Location: '/lessons/' });
        return res.end();
      }
      const asset = assets.get(path);
      if (!asset || !['GET', 'HEAD'].includes(req.method)) {
        throw new RequestError(404, 'ページが見つかりません。');
      }
      const [file, type] = asset;
      const body = readFileSync(join(ROOT, file));
      res.writeHead(200, {
        'Content-Type': type.startsWith('image/') ? type : type + '; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-cache',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      if (error instanceof RequestError) return send(res, error.status, { error: error.message });
      console.error(error);
      send(res, 500, { error: 'サーバーでエラーが発生しました。' });
    }
  });
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3184);
  createGameServer({ trustProxy: process.env.TRUST_PROXY === '1' }).listen(port, '127.0.0.1');
}
module.exports = { createGameServer };
