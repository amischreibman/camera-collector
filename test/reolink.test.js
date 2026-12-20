'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { parseChannelStatus } = require('../src/reolink');

test('reolink channel status becomes 1-based channels with online flag', () => {
  const value = {
    count: 3,
    status: [
      { channel: 2, name: 'enterence east', online: 1 },
      { channel: 0, name: '', online: 0 },
      { channel: 1, name: 'backside ', online: 1 },
    ],
  };
  assert.deepStrictEqual(parseChannelStatus(value), [
    { channel: 1, name: '', online: false },
    { channel: 2, name: 'backside', online: true },
    { channel: 3, name: 'enterence east', online: true },
  ]);
});

test('missing channel status gives an empty list', () => {
  assert.deepStrictEqual(parseChannelStatus(undefined), []);
});
