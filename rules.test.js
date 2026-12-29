'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { initial, movesFrom, apply } = require('./rules');

const Serlva = 1, Vansar = 2, Jant = 4, Rerpan = 5, Kar = 6;
const index = square => (Number(square.slice(1)) - 1) * 12 + square.charCodeAt(0) - 65;

function position(pieces, turn = 1) {
  const state = { ...initial(), b: Array(144).fill(0), turn };
  for (const [square, piece] of Object.entries(pieces)) state.b[index(square)] = piece;
  return state;
}

function move(state, from, to, who = state.turn) {
  return movesFrom(state, index(from), who).find(candidate => candidate.to === index(to));
}

test('Rerpan can safely capture an ordinary piece but cannot capture Serlva inside Nhar', () => {
  const state = position({ D5: Rerpan, E7: -Jant, E3: -Serlva, H10: -Kar });
  assert.equal(move(state, 'D5', 'E7')?.take, -Jant);
  assert.equal(move(state, 'D5', 'E3'), undefined);
  assert.equal(move(state, 'D5', 'C3')?.take, 0);
  state.b[index('E3')] = 0;
  state.b[index('C7')] = -Serlva;
  assert.equal(move(state, 'D5', 'C7'), undefined);
});

test('any legal capture outside Nhar by the same side blocks special capture', () => {
  const state = position({ A3: Vansar, A5: -Jant, D5: Rerpan, E7: -Jant, H10: -Kar });
  assert.equal(move(state, 'A3', 'A5')?.take, -Jant);
  assert.equal(move(state, 'D5', 'E7'), undefined);
  state.b[index('A4')] = Kar;
  assert.equal(move(state, 'A3', 'A5'), undefined);
  assert.equal(move(state, 'D5', 'E7')?.take, -Jant);
});

test('a legal Kar or Rerpan recapture blocks the special capture on the next turn', () => {
  const state = position({ D5: Rerpan, E7: -Jant, F8: -Kar });
  assert.equal(move(state, 'D5', 'E7'), undefined);

  const rerpanReply = position({ B10: Kar, D5: Rerpan, E7: -Jant, F9: -Rerpan, H10: -Kar });
  assert.equal(move(rerpanReply, 'D5', 'E7'), undefined);
  rerpanReply.b[index('F6')] = Kar;
  assert.equal(move(rerpanReply, 'D5', 'E7')?.take, -Jant);
});

test('recapture is evaluated after Nhar collapses, even when inspecting the other side', () => {
  const state = position({ D5: Rerpan, E7: -Kar, E9: -Vansar }, -1);
  assert.equal(move(state, 'D5', 'E7', 1), undefined);
  state.b[index('E9')] = 0;
  state.b[index('B9')] = -Vansar;
  const capture = move(state, 'D5', 'E7', 1);
  assert.equal(capture?.take, -Kar);
  const after = apply(state, capture, 1);
  assert.equal(after.fallen, -1);
  assert.equal(after.turn, -1);
  assert.equal(after.b[index('B9')], -Vansar);
});

test('Nhar stays active with either defending piece and breaks when both are gone', () => {
  for (const [first, last] of [[Kar, Rerpan], [Rerpan, Kar]]) {
    const start = position({ C4: Vansar, C7: -first, C9: -last, A9: -Jant, F5: Serlva, F7: -Serlva });
    const firstCapture = apply(start, move(start, 'C4', 'C7'));
    assert.equal(firstCapture.fallen, 0);
    const whiteTurn = { ...firstCapture, turn: 1 };
    const after = apply(whiteTurn, move(whiteTurn, 'C7', 'C9'));
    assert.equal(after.fallen, -1);
    assert.equal(after.b[index('A9')], -Jant);
    assert.ok(move(after, 'F7', 'E7'));
    assert.equal(move(after, 'F7', 'F9'), undefined);
    assert.deepEqual(movesFrom(after, index('F5'), 1), []);
    assert.equal(move(after, 'C9', 'E9', 1)?.take, 0);
    const blackStep = apply(after, move(after, 'F7', 'E7'));
    assert.equal(blackStep.fallen, -1);
  }
});
