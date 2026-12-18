// sound.js — tiny synthesized chimes (WebAudio, no audio files, works offline).
(function () {
  'use strict';
  const FP = window.FortunePaw;
  let context = null;
  let enabled = true;

  function tone(freq, at, length, type, gain) {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.12, context.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, context.currentTime + at + length);
    osc.connect(amp).connect(context.destination);
    osc.start(context.currentTime + at);
    osc.stop(context.currentTime + at + length);
  }

  function play(name) {
    if (!enabled) return;
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume();
    } catch (err) { return; }
    if (name === 'card') { tone(660, 0, 0.12, 'triangle'); tone(990, 0.06, 0.14, 'triangle'); }
    else if (name === 'hurt') { tone(180, 0, 0.2, 'sawtooth', 0.08); tone(120, 0.05, 0.24, 'sawtooth', 0.07); }
    else if (name === 'heal') { tone(523, 0, 0.16); tone(659, 0.09, 0.16); tone(784, 0.18, 0.22); }
    else if (name === 'shield') { tone(392, 0, 0.18, 'triangle'); tone(587, 0.07, 0.2, 'triangle'); }
    else if (name === 'coin') { tone(1319, 0, 0.1, 'square', 0.05); tone(1760, 0.07, 0.18, 'square', 0.05); }
    else if (name === 'win') { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.13, 0.3, 'triangle', 0.14); }); }
    else if (name === 'lose') { [392, 330, 262, 196].forEach(function (f, i) { tone(f, i * 0.17, 0.32, 'triangle', 0.12); }); }
  }

  FP.sound = {
    play: play,
    toggle: function () { enabled = !enabled; return enabled; },
    isEnabled: function () { return enabled; },
  };
})();
