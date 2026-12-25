// The supplied dice-6 Lottie uses a shared spin and a set of animated faces
// in comp_3 during the landing. Rotate its face numbers as a standard die.
// Entries give the new numbers for the original visible faces 6, 5 and 3.
const dieOrientations = [
  [1, 5, 4],
  [2, 6, 3],
  [3, 5, 1],
  [4, 5, 6],
  [5, 1, 3],
  [6, 5, 3],
];
const diePatterns = ["4", "08", "048", "0268", "02468", "023568"];

// Each rounded face has eight vertices. Opposite straight-edge midpoints
// define the two axes of its pip grid, even when it turns edge-on.
function pipPath(vertices, slot) {
  const mid = (i) => vertices[i].map((x, j) => (x + vertices[i + 1][j]) / 2);
  const [top, right, bottom, left] = [0, 2, 4, 6].map(mid);
  const x = ((slot % 3) - 1) * 0.5,
    y = (Math.floor(slot / 3) - 1) * 0.5;
  const project = (u, v, point) =>
    top.map(
      (t, i) =>
        (point ? (t + bottom[i]) / 2 : 0) +
        (u * (right[i] - left[i])) / 2 +
        (v * (bottom[i] - t)) / 2,
    );
  const r = 0.225,
    k = 0.55228475 * r;
  const tangents = [
    [k, 0],
    [0, k],
    [-k, 0],
    [0, -k],
  ];
  return {
    c: true,
    v: [
      [0, -r],
      [r, 0],
      [0, r],
      [-r, 0],
    ].map(([u, v]) => project(x + u, y + v, true)),
    i: tangents.map(([u, v]) => project(-u, -v, false)),
    o: tangents.map(([u, v]) => project(u, v, false)),
  };
}

function dieArtwork(source, value) {
  // lottie-web mutates animationData while loading.
  const data = structuredClone(source);
  // Leave a margin at the apex of the toss inside the 512px composition.
  const master = data.layers.find((l) => l.nm === "re-master");
  master.ks.s.k = [100, 100, 100];
  master.ks.p.k[1] += 6;
  if (value === 6) return data;
  const [top, left, right] = dieOrientations[value - 1];
  const numbers = [7 - top, 7 - left, right, 7 - right, left, top];
  const landing = data.assets.find((a) => a.id === "comp_3");
  // The six separate highlight dots after frame 153 are specific to six.
  landing.layers = landing.layers.filter(
    (l) =>
      l.refId !== "comp_4" &&
      !(left !== 5 && l.nm.startsWith("Highlight_left_side")) &&
      !(right !== 3 && l.nm.startsWith("Highlight_right_side")),
  );
  for (const layer of landing.layers) {
    const face = /^([1-6])_ /.exec(layer.nm);
    if (!face) continue;
    const number = numbers[Number(face[1]) - 1];
    const base = landing.layers.find((l) => l.ind === layer.ind + 1);
    const frames = base.shapes[0].it[0].ks.k;
    layer.op = base.op;
    layer.ks = structuredClone(base.ks);
    layer.shapes = Array.from(diePatterns[number - 1], (slot) => {
      const group = structuredClone(layer.shapes[0]);
      const [path, fill] = group.it;
      fill.c.k =
        number === 1 ? [0.91, 0.145, 0.145, 1] : [0.098, 0.098, 0.098, 1];
      path.ks.k = frames.map((frame) => ({
        ...frame,
        s: [pipPath(frame.s[0].v, Number(slot))],
      }));
      return group;
    });
  }
  return data;
}

// Keep at most one paused player per result. Each on-board canvas copies
// its own frame so doubles can use different timing without sharing pixels.
const diceArt = (() => {
  const players = new Map();
  let source;
  if (typeof fetch === "function") {
    fetch("assets/dice-6.json")
      .then((response) => response.json())
      .then((data) => {
        source = data;
      })
      .catch(() => {}); // The built-in CSS dice also work offline.
  }
  function player(value) {
    if (!players.has(value)) {
      const canvas = document.createElement("canvas");
      canvas.width = source.w;
      canvas.height = source.h;
      const animation = window.lottie.loadAnimation({
        animationData: dieArtwork(source, value),
        renderer: "canvas",
        autoplay: false,
        loop: false,
        rendererSettings: {
          context: canvas.getContext("2d"),
          clearCanvas: true,
          dpr: 1,
        },
      });
      animation.setSubframe(true);
      players.set(value, { canvas, animation });
    }
    return players.get(value);
  }
  function draw(box, values, progress) {
    if (!box || !source || !window.lottie) return false;
    try {
      values.forEach((value, i) => {
        const { canvas, animation } = player(value);
        let target = box.querySelectorAll(".dieArt")[i];
        if (!target) {
          target = document.createElement("canvas");
          target.width = canvas.width;
          target.height = canvas.height;
          target.className = "dieArt";
          target.setAttribute("aria-hidden", "true");
          box.append(target);
        }
        // Offset the second roll slightly; both land within the same 3 seconds.
        const u = i
          ? progress - 0.036 * Math.sin(Math.PI * progress)
          : progress;
        const frame = Math.min(
          animation.totalFrames - 1,
          u * animation.totalFrames,
        );
        if (target.dataset.frame === String(frame)) return;
        animation.goToAndStop(frame, true);
        const ctx = target.getContext("2d");
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(canvas, 0, 0);
        target.dataset.frame = frame;
      });
      box.classList.add("illustrated");
      return true;
    } catch (error) {
      console.warn("Dice artwork unavailable", error);
      box.classList.remove("illustrated");
      source = null;
      return false;
    }
  }
  return { draw };
})();
