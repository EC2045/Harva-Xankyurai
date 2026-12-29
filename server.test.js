'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const { createGameServer } = require('./server');

async function setup(t, options) {
  const server = createGameServer(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  return async (route, body, token) => {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(base + '/api/' + route, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, ...await res.json() };
  };
}

test('public matching validates turns and synchronizes a legal move', async t => {
  const call = await setup(t);
  const white = await call('match', {});
  assert.equal(white.room.phase, 'waiting');
  const black = await call('match', {});
  assert.equal(black.room.code, white.room.code);
  assert.equal(black.room.phase, 'playing');
  const move = { from: 0, to: 24, ply: 0 };
  assert.equal((await call('move', move, black.token)).status, 409);
  assert.equal((await call('move', { ...move, to: 12 }, white.token)).status, 400);
  const legal = { from: 12, to: 25, ply: 0 };
  const moved = await call('move', legal, white.token);
  assert.equal(moved.status, 200);
  assert.equal(moved.room.active, 1);
  assert.equal(moved.room.state.b[25], 6);
  assert.equal((await call('move', legal, white.token)).status, 409);
  assert.deepEqual((await call('room', undefined, black.token)).room.moves, moved.room.moves);
});

test('private and public games share four active slots while ready rooms queue', async t => {
  const call = await setup(t);
  const key = '合言葉です123';
  const locked = await call('create', { key });
  assert.equal(locked.room.locked, true);
  assert.equal(Object.hasOwn(locked.room, 'key'), false);
  assert.equal((await call('join', { code: locked.room.code, key: 'incorrect' })).status, 404);
  const room = await call('join', { code: locked.room.code, key });
  assert.equal(room.room.phase, 'playing');
  assert.equal((await call('join', { code: locked.room.code, key })).status, 409);
  for (let i = 0; i < 3; i++) {
    await call('match', {});
    assert.equal((await call('match', {})).room.phase, 'playing');
  }
  const queuedHost = await call('match', {});
  const queuedGuest = await call('match', {});
  assert.equal(queuedGuest.room.phase, 'waiting');
  assert.equal(queuedGuest.room.seats.length, 2);
  const nextHost = await call('create', { key });
  const nextGuest = await call('join', { code: nextHost.room.code, key });
  assert.equal(nextGuest.room.phase, 'waiting');
  await call('leave', {}, locked.token);
  assert.equal((await call('room', undefined, queuedHost.token)).room.phase, 'playing');
  assert.equal((await call('room', undefined, nextHost.token)).room.phase, 'waiting');
});

test('an abandoned game frees a slot and the remaining player sees why it ended', async t => {
  let time = Date.now();
  const call = await setup(t, { now: () => time });
  const white = await call('match', {});
  await call('match', {});
  time += 90_000;
  assert.equal((await call('room', undefined, white.token)).room.phase, 'playing');
  time += 31_000;
  const report = await call('room', undefined, white.token);
  assert.equal(report.room.phase, 'closed');
  assert.match(report.room.closed, /接続/);
});

test('online games accept a safe Rerpan capture inside Nhar when no outside capture exists', async t => {
  const call = await setup(t);
  const white = await call('match', {});
  const black = await call('match', {});
  const square = coordinate => (Number(coordinate.slice(1)) - 1) * 12 + coordinate.charCodeAt(0) - 65;
  const sequence = [
    ['C1', 'D3'], ['D11', 'E10'],
    ['D3', 'E5'], ['E10', 'F9'],
    ['C2', 'D3'], ['F9', 'E8'],
    ['J1', 'I3'], ['E8', 'F7'],
    ['E5', 'F7'],
  ];
  for (const [ply, [from, to]] of sequence.entries()) {
    const player = ply % 2 === 0 ? white : black;
    const result = await call('move', { from: square(from), to: square(to), ply }, player.token);
    assert.equal(result.status, 200, from + ' → ' + to);
  }
  const { room } = await call('room', undefined, black.token);
  assert.equal(room.moves.at(-1).take, -6);
  assert.equal(room.state.b[square('F7')], 5);
  assert.equal(room.state.fallen, 0);
});
