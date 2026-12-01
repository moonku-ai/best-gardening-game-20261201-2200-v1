// Audio: real earshot SFX (ogg files under game/sounds/) for the main verbs,
// plus a gentle WebAudio music loop synthesised at runtime. Everything is
// lazy: nothing plays before the first user gesture, and a missing file
// never breaks the game.
const SFX = {
  dig: 'sounds/dig.ogg',
  plant: 'sounds/plant.ogg',
  water: 'sounds/water.ogg',
  harvest: 'sounds/harvest.ogg',
  coin: 'sounds/coin.ogg',
  click: 'sounds/click.ogg',
  win: 'sounds/win.ogg',
  weed: 'sounds/weed.ogg',
};

export function createAudio() {
  const a = {
    ctx: null,
    musicTimer: null,
    muted: false,
    unlocked: false,
    els: {},
    ensure() {
      if (a.unlocked) return;
      a.unlocked = true;
      for (const [name, src] of Object.entries(SFX)) {
        try {
          const el = new Audio(src);
          el.preload = 'auto';
          el.volume = 0.6;
          a.els[name] = el;
        } catch { /* a silent game is still a game */ }
      }
      try {
        a.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { a.ctx = null; }
    },
    play(name) {
      if (a.muted || !a.unlocked) return;
      const el = a.els[name];
      if (!el) return;
      try {
        el.currentTime = 0;
        const p = el.play();
        if (p && p.catch) p.catch(() => {});
      } catch { /* ignore */ }
    },
    setMuted(m) {
      a.muted = m;
      if (a.ctx) {
        if (m) a.stopMusic();
        else a.startMusic();
      }
    },
    // A slow pentatonic pluck loop, scheduled ahead — never setInterval.
    startMusic() {
      if (!a.ctx || a.muted || a.musicTimer !== null) return;
      if (a.ctx.state === 'suspended') a.ctx.resume().catch(() => {});
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      let step = 0;
      let nextTime = a.ctx.currentTime + 0.1;
      const tick = () => {
        if (!a.ctx || a.muted) { a.musicTimer = null; return; }
        while (nextTime < a.ctx.currentTime + 0.6) {
          const note = scale[[0, 2, 1, 4, 3, 5, 4, 2][step % 8]];
          const osc = a.ctx.createOscillator();
          const g = a.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = note;
          g.gain.setValueAtTime(0.0001, nextTime);
          g.gain.exponentialRampToValueAtTime(0.05, nextTime + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, nextTime + 1.4);
          osc.connect(g).connect(a.ctx.destination);
          osc.start(nextTime);
          osc.stop(nextTime + 1.5);
          nextTime += 0.55;
          step += 1;
        }
        a.musicTimer = setTimeout(tick, 200);
      };
      tick();
    },
    stopMusic() {
      if (a.musicTimer !== null) { clearTimeout(a.musicTimer); a.musicTimer = null; }
    },
  };
  return a;
}
