// One forward somersault per die. The lateral separation follows the same
// parabolic flight, so the dice land without any secondary rocking.
function diePose(progress, index) {
  const hit = 0.94;
  const u = Math.min(1, Math.max(0, progress / hit));
  const arc = 4 * u * (1 - u);
  const height = arc * (index ? 2.28 : 2.45);
  return {
    dx: (index ? 1 : -1) * arc * 0.48,
    height,
    spin: 360 * (u - 1),
    yaw: index ? -27 : 24,
    hit,
  };
}
function diceImpact(box, index, pose) {
  const burst = document.createElement("div");
  burst.className = "impact";
  const center =
    box.querySelectorAll(".cube").length === 1 ? 0 : index ? 0.92 : -0.92;
  burst.style.left = "calc(50% + " + (center + pose.dx) + "em)";
  burst.style.top = "1.22em";
  box.appendChild(burst);
  const ripple = document.createElement("b");
  burst.appendChild(ripple);
  const wave = ripple.animate(
    [
      { transform: "scale(.2,.08)", opacity: 1 },
      { transform: "scale(1,.42)", opacity: 0 },
    ],
    { duration: 180, easing: "ease-out", fill: "forwards" },
  );
  wave.onfinish = () => burst.remove();
  for (let j = 0; j < 9; j++) {
    const ray = document.createElement("s");
    burst.appendChild(ray);
    const a = ((j + 0.14 * index) * Math.PI * 2) / 9;
    const r = j % 2 ? 1.12 : 1.48;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.48;
    const at = (u, h) =>
      "translate(" +
      x * u +
      "em," +
      (y * u - h) +
      "em) rotate(" +
      u * 145 +
      "deg)";
    ray.animate(
      [
        { transform: at(0.25, 0), opacity: 0.8 },
        { transform: at(0.66, 0.43), opacity: 1, offset: 0.4 },
        { transform: at(1, 0), opacity: 0 },
      ],
      { duration: 140 + 20 * (j % 3), fill: "forwards" },
    );
  }
}
function animateDice(game) {
  // The explicit game setting also works in embedded browsers that report
  // reduced motion for every session.
  const reduced = db.diceMotion === "off";
  const previous = [0, 0];
  let landed = false,
    bounced = false;
  sfx.play(reduced ? "roll" : "grab");
  let start;
  const box = $(".toss");
  if (box) diceArt.draw(box, game.dice, reduced ? 1 : 0);
  return new Promise((resolve) => {
    function frame(now) {
      const box = $(".toss");
      if (!box || match !== game || game.done) return resolve();
      start ??= now;
      const u = Math.max(0, Math.min(1, (now - start) / game.rollTime));
      const illustrated = diceArt.draw(box, game.dice, reduced ? 1 : u);
      // The two dice share the impacts at frames 60 and 100 of dice-6.json.
      const impact = illustrated ? 60 / 180 : diePose(u, 0).hit;
      if (!reduced && !landed && u >= impact) {
        sfx.play("roll");
        landed = true;
        bounced = u >= 100 / 180;
      }
      if (illustrated && !reduced && landed && !bounced && u >= 100 / 180) {
        sfx.play("bounce");
        bounced = true;
      }
      if (!illustrated)
        box.querySelectorAll(".cube").forEach((cube, i) => {
          const pose = diePose(u, i);
          const { dx, height, spin, yaw, hit } = pose;
          if (reduced) {
            cube.style.transform = `translateY(${-height * 0.075}em) rotateX(-54deg) rotateY(${yaw}deg)`;
            return;
          }
          cube.style.transform = `translate3d(${dx}em,${-height * 0.83}em,${height * 0.35}em) rotateX(${-54 + spin}deg) rotateY(${yaw}deg)`;
          box.style.setProperty("--shift" + i, dx + "em");
          box.style.setProperty("--shadow" + i, 1 - height * 0.28);
          if (previous[i] < hit && u >= hit) diceImpact(box, i, pose);
          previous[i] = u;
        });
      if (u >= 1) resolve();
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
