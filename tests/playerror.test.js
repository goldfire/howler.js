const test = require('node:test');
const assert = require('node:assert/strict');
const { Howl } = require('../src/howler.core');

global.window = {};

test('HTML5 playerror preserves the message and original rejection', async () => {
  const howl = new Howl({ src: 'test.mp3', preload: false, html5: true });
  const error = new DOMException('Interrupted', 'AbortError');
  const node = { readyState: 4, paused: true, play: () => Promise.reject(error) };
  howl._state = 'loaded';
  howl._sprite = { __default: [0, 1000] };
  howl._sounds.push({ _id: 1, _paused: true, _node: node, _rate: 1 });

  const errors = [];
  howl.on('playerror', (...args) => errors.push(args));
  const emitted = new Promise(resolve => howl.once('playerror', resolve));
  howl.play(1);
  await emitted;
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.equal(errors.length, 1);
  assert.equal(errors[0][0], 1);
  assert.match(errors[0][1], /^Playback was unable to start/);
  assert.equal(errors[0][2], error);
  assert.equal(howl.playing(1), false);
});
