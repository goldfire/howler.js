const test = require('node:test');
const assert = require('node:assert/strict');
const { Howl, Howler } = require('../src/howler.core');

global.window = {};

function createTrack(userAgent, ended) {
  Howler._navigator = { userAgent, appVersion: '' };
  const howl = new Howl({ src: 'test.mp3', preload: false, html5: true });
  const node = {
    ended, readyState: 4, duration: 10, position: ended ? 10 : 5,
    get currentTime() { return this.position; },
    set currentTime(value) {
      if (this.ended) this.restarted = true;
      this.position = value;
    },
    pause() { this.paused = true; },
    play() { this.paused = false; },
    addEventListener() {}
  };
  howl._state = 'loaded';
  howl._sprite = { __default: [0, 10000] };
  howl._sounds.push({ _id: 1, _node: node, _sprite: '__default', _rate: 1 });
  return { howl, node };
}

test('natural completion on Tizen defers rewinding until explicit replay', () => {
  const { howl, node } = createTrack('SMART-TV Tizen 8.0', true);
  howl._ended(howl._sounds[0]);
  assert.equal(node.restarted, undefined);
  assert.equal(node.paused, true);
  assert.equal(howl.seek(1), 0);
  howl.play(1);
  assert.equal(node.currentTime, 0);
  assert.equal(node.paused, false);
});

test('explicit stop during playback on Tizen still rewinds', () => {
  const { howl, node } = createTrack('Tizen', false);
  howl.stop(1);
  assert.equal(node.currentTime, 0);
});

test('natural completion on other browsers still rewinds', () => {
  const { howl, node } = createTrack('Chrome', true);
  howl._ended(howl._sounds[0]);
  assert.equal(node.currentTime, 0);
});
