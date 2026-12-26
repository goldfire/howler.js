const test = require('node:test');
const assert = require('node:assert/strict');
const { Howl, Howler } = require('../src/howler.core');

test('delayed loop callbacks keep concurrent tracks aligned to the audio clock', t => {
  const howl = new Howl({ src: 'test.wav', preload: false });
  howl._webAudio = true;
  howl._state = 'loaded';
  howl._sprite = { clip: [2000, 4000, true] };
  Howler.ctx = { currentTime: 0 };

  const timers = [];
  t.mock.method(global, 'setTimeout', (fn, delay) => {
    timers.push({ fn, delay });
    return timers.length;
  });
  const ended = [];
  howl.on('end', id => ended.push(id));
  howl._sounds = [1, 2].map(id => ({
    _id: id, _start: 2, _stop: 6, _sprite: 'clip', _loop: true,
    _seek: 2, _rate: 2, _paused: false, _playStart: 0
  }));

  // Both loops take two seconds. One callback runs on time, the other late.
  Howler.ctx.currentTime = 2;
  howl._ended(howl._sounds[0]);
  Howler.ctx.currentTime = 2.5;
  howl._ended(howl._sounds[1]);
  timers.filter(timer => timer.delay === 0).forEach(timer => timer.fn());
  assert.deepEqual(ended, [1, 2]);
  assert.equal(howl.seek(1), 3);
  assert.equal(howl.seek(2), 3);
  assert.deepEqual(timers.filter(timer => timer.delay > 0).map(timer => timer.delay), [2000, 1500]);

  // After several missed boundaries, schedule only the next one.
  Howler.ctx.currentTime = 10.25;
  timers.find(timer => timer.delay === 1500).fn();
  assert.equal(howl.seek(2), 2.5);
  assert.equal(timers.at(-1).delay, 1750);
});
