// Run with: node --test tests/html5-pause.test.js
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('events');

class FakeAudio extends EventEmitter {
  constructor() {
    super();
    this.duration = 10;
    this.currentTime = 0;
    this.paused = true;
    this.volume = 1;
    this.playbackRate = 1;
    this.readyState = 4;
    this.oncanplaythrough = null;
  }
  canPlayType() { return 'maybe'; }
  load() {}
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
    this.emit('pause');
  }
  addEventListener(event, fn) { this.on(event, fn); }
  removeEventListener(event, fn) { this.removeListener(event, fn); }
}

global.window = global;
Object.defineProperty(global, 'navigator', { value: { userAgent: 'node', platform: 'node', appVersion: 'node' }, configurable: true });
global.location = { protocol: 'http:' };
global.document = {
  createElement: () => new FakeAudio(),
  addEventListener: () => {},
  removeEventListener: () => {},
};
global.Audio = FakeAudio;

const { Howl } = require('../src/howler.core.js');

test('pause event fires when the HTML5 audio element is paused externally', async () => {
  const sound = new Howl({ src: ['sound.mp3'], html5: true });
  const node = sound._sounds[0]._node;
  // Simulate the element finishing loading.
  node.emit('canplaythrough');

  const id = sound.play();
  await new Promise(resolve => setTimeout(resolve, 0));
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.strictEqual(sound.playing(id), true);

  let pauseEvents = 0;
  sound.on('pause', () => { pauseEvents++; });

  // The system pauses the element directly, bypassing howl.pause().
  node.pause();
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.strictEqual(pauseEvents, 1);
  assert.strictEqual(sound.playing(id), false);
});

test('pause event fires only once for howl.pause()', async () => {
  const sound = new Howl({ src: ['sound.mp3'], html5: true });
  const node = sound._sounds[0]._node;
  node.emit('canplaythrough');
  sound.play();
  await new Promise(resolve => setTimeout(resolve, 0));

  let pauseEvents = 0;
  sound.on('pause', () => { pauseEvents++; });
  sound.pause();
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.strictEqual(pauseEvents, 1);
});
