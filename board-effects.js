// Visual only. The match owns effect timing and resolves the damage afterwards.
function boardEffects(game) {
  const stage = $(".stage");
  const canvas = document.createElement("canvas");
  canvas.className = "cityFX";
  canvas.setAttribute("aria-hidden", "true");
  main.append(canvas);
  const ctx = canvas.getContext("2d");
  const event = game.bulletin?.kind === "event";
  const kind = event ? "event" : game.impact.kind;
  const targets = event
    ? [game.event]
    : game.impact.tiles.map((i) => game.tiles[i]);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spell = game.impact?.duration ? game.impact : null;
  const player = spell && game.players.find((p) => p.i === spell.player);
  const start =
    performance.now() - (spell ? Math.max(0, Date.now() - spell.start) : 0);
  const duration = spell?.duration ?? (event ? 2400 : 1600);
  if (kind === "quake" && !reduced) stage.classList.add("quakeShake");
  function disc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function glow(x, y, r, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    disc(x, y, r, light);
  }
  function line(x, y, u, v, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  // Time-based trajectories keep the burst and its trails aligned on slow devices.
  const bursts = [
    [0.2, 0.28, 0, "#ff6975"],
    [0.81, 0.37, 0.09, "#41edff"],
    [0.54, 0.16, 0.28, "#ffbc35"],
    [0.14, 0.63, 0.56, "#ffc836"],
    [0.86, 0.66, 0.66, "#ff61ce"],
    [0.32, 0.25, 0.94, "#55ffcc"],
    [0.7, 0.22, 1.06, "#ff9940"],
  ];
  function fireworks(t, w, h) {
    const size = Math.min(w, h);
    ctx.fillStyle =
      "rgba(9,13,47," + 0.43 * Math.min(1, t * 3, (2.4 - t) * 3) + ")";
    ctx.fillRect(0, 0, w, h);
    for (const [x, y, delay, color] of bursts) {
      const age = t - delay;
      if (age < 0 || age > 1.35) continue;
      ctx.save();
      ctx.translate(x * w, y * h);
      const r = size * 0.18;
      if (age < 0.32) {
        const dy = r * 2.3 * (1 - age / 0.32) ** 2;
        line(0, dy, 0, dy + r * 0.34, 2, "#ffd469");
        glow(0, dy, 12, "#ffca33");
        disc(0, dy, 3, "#ffffdb");
      } else {
        const u = age - 0.32;
        glow(0, 0, r * 0.63 * u + 4, color + "66");
        for (let i = 0; i < 50; i++) {
          const a = i * 2.4 + delay;
          const velocity = r * (0.45 + (0.55 * ((i * 17) % 47)) / 46);
          const point = (v) => {
            const d = velocity * (1 - Math.exp(-v * 3.5));
            return [d * Math.cos(a), d * Math.sin(a) + v * v * r * 0.59];
          };
          const [px, py] = point(u);
          const [ox, oy] = point(Math.max(0, u - 0.14));
          ctx.globalAlpha =
            Math.max(0, 1 - u * u) * (0.82 + 0.18 * Math.cos(32 * u + i));
          line(
            ox,
            oy,
            px,
            py,
            Math.max(1.6, size * 0.005),
            i % 4 ? color : "#ffe79a",
          );
          disc(px, py, Math.max(1.1, size * 0.0037), "#fffef1");
        }
      }
      ctx.restore();
    }
  }
  function flame(t) {
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.78 + i * 0.29) % 1;
      disc(
        Math.sin(i * 4) * 20 + u * 16,
        -46 - u * 68,
        5 + u * 16,
        "rgba(45,34,49," + 0.52 * (1 - u) + ")",
      );
    }
    glow(0, -28, 78, "#ff6212dc");
    for (let i = -3; i <= 3; i++) {
      const phase = t * 14 + i * 5;
      const x = i * 10;
      const h = 56 - 9 * Math.abs(i) + 11 * Math.cos(phase);
      for (const [scale, color] of [
        [1.5, "#d52b0c"],
        [1.2, "#ff8313"],
        [0.78, "#ffe136"],
        [0.42, "#fff9aa"],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, 3);
        ctx.bezierCurveTo(
          x - 16 * scale,
          0,
          x - 6,
          -h * 0.46,
          x + 13 * Math.sin(phase * 0.6),
          -h * scale,
        );
        ctx.bezierCurveTo(x + 5, -h * 0.26, x + 19 * scale, -9, x, 3);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    for (let i = 0; i < 17; i++) {
      const u = (t * 1.6 + i * 0.37) % 1;
      disc(Math.sin(i * 3 + u) * 36, -18 - u * 85, 2 - u, "#ffea72");
    }
  }
  function quake(t) {
    ctx.scale(1, 0.68);
    glow(0, 0, 65, "#f54d19");
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      const k = Math.min(1, t * 3.5);
      for (const [width, color] of [
        [8, "#3d211c"],
        [3, "#ffbe50"],
      ]) {
        line(0, 0, 22 * k, 4, width, color);
        line(22 * k, 4, 18 * k, -6, width, color);
        line(18 * k, -6, 54 * k, -3, width, color);
      }
    }
    for (let i = 0; i < 38; i++) {
      const u = (i * 0.183 + t * 1.4) % 1;
      const x = Math.cos(i * 7) * (23 + u * 36);
      const y = Math.sin(i * 7) * 20 - 90 * u * (1 - u) * (1 + (i % 4));
      if (i % 2)
        disc(x, y, 4 + u * 16, "rgba(242,203,148," + 0.9 * (1 - u) + ")");
      else {
        ctx.fillStyle = i % 4 ? "#a66432" : "#653e27";
        ctx.fillRect(x, y, 7, 9);
      }
    }
  }
  function power(t) {
    glow(0, -30, 87, "#16135acc");
    const sway = 9 * Math.sin(21 * t);
    for (const [width, color] of [
      [16, "#413dca"],
      [9, "#52daff"],
      [4, "#fff"],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(17 + sway, -108);
      ctx.lineTo(-16, -50);
      ctx.lineTo(14, -54);
      ctx.lineTo(-8 + sway, 0);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        d = 29 + 9 * Math.sin(t * 18 + i);
      line(
        d * Math.cos(a),
        d * Math.sin(a) - 18,
        (d + 12) * Math.cos(a),
        (d + 12) * Math.sin(a) - 18,
        3,
        "#ffe981",
      );
    }
  }
  const tau = Math.PI * 2;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  function ring(radius, width, color, start = 0, sweep = tau) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, start + sweep);
    ctx.stroke();
  }
  function portal(t, exit) {
    const hue = exit ? "#14f9fa" : "#d785ff";
    const spin = (exit ? -1 : 1) * t;
    glow(0, -8, 80, hue + "a0");
    ctx.save();
    ctx.scale(1, 0.54);
    disc(0, 0, 43, "#210e58d0");
    glow(0, 0, 41, exit ? "#3586ff" : "#9928fa");
    ring(44, 8, "#35117c");
    ring(44, 4, hue);
    ring(40, 2, "#fff");
    ring(57, 1.6, hue);
    for (let i = 0; i < 12; i++) {
      const a = spin * 1.8 + (i * tau) / 12;
      ring(50, 3, "#fffceb", a, 0.28);
      const x = 54 * Math.cos(a),
        y = 54 * Math.sin(a);
      line(x, y, x * 1.14, y * 1.14, 3, hue);
      const r = 9 + 8 * (i % 4);
      ring(r, 2.5, hue, -spin * 5 + (i * tau) / 3 + r * 0.1, 1.1);
    }
    ctx.restore();
    for (let i = 0; i < 30; i++) {
      const v = (i * 0.37 + t * 0.86) % 1,
        u = exit ? v : 1 - v;
      const a = i * 2.4 + spin * 4,
        r = 30 + 12 * u;
      const x = r * Math.sin(a),
        y = r * 0.45 * Math.cos(a) - u * 95;
      const size = 2.8 * Math.sin(Math.PI * v);
      glow(x, y, 4 * size, hue + "dd");
      disc(x, y, size, "white");
    }
  }
  function frost(t) {
    const rise = clamp(t * 3);
    glow(0, -34, 85, "#3adfffbc");
    ctx.save();
    ctx.scale(1, rise);
    // Layer transparent facets across the pawn, with spires on both sides.
    for (const [x, y, w, h] of [
      [-39, 0, 13, 52],
      [35, 2, 16, 62],
      [0, 7, 35, 93],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(x * 0.008);
      const pts = [
        [0, -h],
        [w, -h * 0.72],
        [w * 0.85, -6],
        [0, 0],
        [-w * 0.85, -6],
        [-w, -h * 0.72],
      ];
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = [
          "#bdffffa8",
          "#2ca3ff85",
          "#2978cccd",
          "#55defbab",
          "#84edff63",
          "#f3ffffa8",
        ][i];
        ctx.strokeStyle = "#e2ffffc7";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-w * 0.33, -h * 0.32);
        ctx.lineTo(...pts[i]);
        ctx.lineTo(...pts[(i + 1) % pts.length]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    for (let i = 0; i < 22; i++) {
      const u = (i * 0.33 + t * 0.69) % 1;
      const x = Math.sin(i * 7 + t) * 63,
        y = -115 + u * 131;
      disc(x, y, 2.4 * Math.sin(u * Math.PI), "#ffffff");
    }
    ctx.save();
    ctx.translate(0, -99 * rise);
    ctx.rotate(t * 0.62);
    disc(0, 0, 19, "#076ad1");
    ring(19, 2, "#9effff");
    for (let i = 0; i < 6; i++) {
      ctx.rotate(tau / 6);
      line(0, 0, 0, 15, 2.5, "white");
      for (const side of [-1, 1]) line(0, 8, 5 * side, 12, 2, "white");
    }
    ctx.restore();
  }

  const draw = { fire: flame, power, quake, portal, freeze: frost };
  function frame(now) {
    if (!canvas.isConnected) return;
    const elapsed = Math.max(0, now - start);
    if (elapsed >= duration) return canvas.remove();
    const bounds = canvas.getBoundingClientRect(),
      board = stage.getBoundingClientRect();
    const width = bounds.width,
      height = bounds.height,
      dpr = Math.min(devicePixelRatio, 2);
    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = ctx.lineJoin = "round";
    const t = reduced ? 0.75 : elapsed / 1000;
    if (event) fireworks(t, width, height);
    ctx.globalAlpha = reduced
      ? 1
      : Math.min(1, elapsed / 120, (duration - elapsed) / 180);
    const phase = reduced ? 0.2 : clamp(elapsed / duration);
    // Swap the rendered pawn between gates only while it is fully submerged.
    // The match moves the actual player once the spell resolves.
    if (kind === "portal" && !reduced) {
      const size = clamp((Math.abs(phase - 0.5) - 0.05) * 4);
      game.drawTokens({
        player: player.i,
        tile: targets[phase < 0.5 ? 0 : 1].i,
        size,
      });
    }
    for (const tile of targets) {
      const { x, z } = player
        ? game.position(player, { player: player.i, tile: tile.i, size: 1 })
        : projectLot(tile);
      ctx.save();
      ctx.translate(
        board.left - bounds.left + board.width * (0.5 + x / 100),
        board.top -
          bounds.top +
          board.height / 2 +
          (board.width * (projectDepth(z) - 0.85)) / 100,
      );
      const scale = Math.max(0.46, (plotWidth() * board.width) / 10000);
      ctx.scale(scale, scale);
      if (event) {
        ctx.scale(1, 0.58);
        ctx.strokeStyle = "#fff68d";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 49 + 6 * Math.sin(t * 10), 0, 2 * Math.PI);
        ctx.stroke();
      } else draw[kind](t, tile === targets[1]);
      ctx.restore();
    }
    if (!reduced) requestAnimationFrame(frame);
  }
  frame(performance.now());
}
