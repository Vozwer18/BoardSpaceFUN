// Playback of local CC0 recordings. Game logic never waits for audio.
const sfx = (() => {
  const clips = {
    start: ["card-fan-1", 0.75],
    event: ["confirmation_001", 0.56],
    monopoly: ["chips-stack-1", 0.88],
    win: ["confirmation_003", 0.78],
    loss: ["error_004", 0.54],
    shake: ["dice-shake-1", 0.54],
    grab: ["dice-grab-1", 0.64],
    roll: ["dice-throw-1", 0.82],
    bounce: ["dice-throw-2", 0.54],
    stepA: ["chip-lay-1", 0.24],
    stepB: ["chip-lay-2", 0.34],
    purchase: ["chips-handle-2", 0.88],
    card: ["card-slide-1", 0.52],
  };
  const buffers = new Map();
  const active = new Map();
  let pendingStart = false;
  let context, master;
  let lastStep = -1,
    alternate = false;
  const volume = () => {
    const value = Number(db.sfxVolume);
    return value >= 0 && value <= 100 ? value : 60;
  };
  function enable() {
    if (db.sfx === "off" || !window.AudioContext) return;
    if (!context) {
      try {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = volume() / 100;
        master.connect(context.destination);
      } catch {
        return;
      }
      for (const [key, [file]] of Object.entries(clips)) {
        fetch("assets/sfx/" + file + ".wav")
          .then((r) => r.arrayBuffer())
          .then((data) => context.decodeAudioData(data))
          .then((buffer) => {
            buffers.set(key, buffer);
            if (key === "start" && pendingStart) {
              pendingStart = false;
              play("start");
            }
          })
          .catch(() => {}); // A missing clip only silences that effect.
      }
    }
    if (context.state !== "running") context.resume().catch(() => {});
  }
  function stop(keep) {
    pendingStart = false;
    for (const [source, key] of active)
      if (key !== keep) {
        source.stop();
        active.delete(source);
      }
    lastStep = -1;
  }
  function play(key) {
    if (
      db.sfx === "off" ||
      !volume() ||
      document.hidden ||
      context?.state !== "running"
    )
      return;
    if (key === "ting") {
      const now = context.currentTime;
      for (const hz of [1046.5, 2093]) {
        const tone = context.createOscillator(),
          gain = context.createGain();
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(
          hz < 2000 ? 0.11 : 0.035,
          now + 0.009,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
        tone.connect(gain).connect(master);
        tone.start(now);
        tone.stop(now + 0.5);
      }
      return;
    }
    if (key === "step") {
      // Leave space between taps on long journeys and accelerated bot turns.
      if (context.currentTime - lastStep < 0.14) return;
      lastStep = context.currentTime;
      alternate = !alternate;
      key = alternate ? "stepA" : "stepB";
    }
    const buffer = buffers.get(key);
    if (!buffer) {
      if (key === "start") pendingStart = true;
      return;
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = clips[key][1];
    source.connect(gain).connect(master);
    active.set(source, key);
    source.onended = () => active.delete(source);
    source.start();
  }
  function setEnabled(on) {
    db.sfx = on ? "on" : "off";
    if (on) enable();
    else stop();
  }
  function setVolume(value) {
    db.sfxVolume = value;
    if (master) master.gain.value = volume() / 100;
  }
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) stop();
  });
  document.addEventListener?.(
    "click",
    () => {
      if (context && context.state !== "running") enable();
    },
    true,
  );
  return { enable, play, stop, volume, setEnabled, setVolume };
})();
