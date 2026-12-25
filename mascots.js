import { Kit } from "./architecture.js";
import * as T from "./assets/three.module.min.js";

// A weighted enamel base and a tilted figurine keep faces readable from above.
export function pawn(p, tilt = -0.35) {
  const id = p.id,
    coat = colors[p.i],
    ink = "#311f28",
    cream = "#fff2d9",
    white = "#fffaff",
    gold = "#ffc348",
    rose = "#ff8c87";
  const human = id < 4 || id === 12 || id === 13;
  const fur = [
    "#ffbc83",
    "#ffcea6",
    "#ecac76",
    "#ffcfaf",
    "#9f918b",
    "#de8235",
    "#fff8e9",
    "#ff7c16",
    "#955231",
    "#ffdb9b",
    "#7b7276",
    "#fff8f2",
    "#ffd0af",
    "#d98d59",
    "#cf7732",
    "#283b58",
  ][id];
  const hair =
    id === 12
      ? "#ffb735"
      : id === 2
        ? "#35202b"
        : id === 1
          ? "#9a3926"
          : "#633124";
  const obj = new T.Group(),
    base = new Kit(),
    body = new Kit();
  for (const [y, r, h, col] of [
    [0.14, 2.19, 0.26, "#53302b"],
    [0.3, 2.21, 0.13, gold],
    [0.54, 2.13, 0.38, coat],
    [0.78, 2, 0.14, gold],
    [0.88, 1.89, 0.1, coat],
  ])
    base.add("round", col, 0, y, 0, r, h, r);
  obj.add(base.build());
  const add = body.add.bind(body);
  const o = (col, x, y, z, w, h = w, d = w, rz = 0) =>
    add("orb", col, x, y, z, w, h, d, rz);
  const curve = (col, x, y, z, w, h, thickness, angle = Math.PI) =>
    add("arc", col, x, y, z, w, h, thickness, angle);
  const hat = (col, x, y, z, w, h, d, rz = 0) =>
    add("spire", col, x, y, z, w, h, d, rz);
  const sides = [-1, 1];
  // Build the silhouette first. The seat colour stays on clothing and the plinth.
  const belt = (color, y, w, d) => o(color, 0, y, 0, w, 0.21, d);
  const button = (x, y, z) => o(gold, x, y, z, 0.12, 0.12, 0.08);
  const tail = (points, clrs) => {
    points.forEach(([x, y, z, r], n) =>
      o(clrs[n % clrs.length], x, y, z, r, r * 1.18, r * 0.92),
    );
  };
  const bow = (x, y, z, color) => {
    for (const s of sides)
      o(color, x + s * 0.32, y, z, 0.39, 0.3, 0.17, s * 0.34);
    o(gold, x, y, z + 0.12, 0.18);
  };
  if (human) {
    // Explorers, a photographer, a scholar, a runner, a princess and a captain.
    const dress = id === 1 || id === 12,
      uniform = id === 13;
    const trim = dress ? cream : uniform ? gold : "#40314a";
    o(coat, 0, 1.99, 0, 1.19, 1.24, 0.89);
    o(cream, 0, 2.24, 0.65, 0.45, 0.63, 0.27);
    for (const s of sides) {
      const stride = id === 3 ? s * 0.48 : 0.08;
      o(dress ? fur : trim, s * 0.57, 0.87, stride, 0.43, 0.67, 0.45);
      o(
        id === 3 ? cream : "#542d20",
        s * 0.61,
        0.37,
        stride + 0.23,
        0.54,
        0.39,
        0.72,
      );
      o(coat, s * 1.12, 2, 0.04, 0.42, 0.83, 0.49, s * 0.44);
      const waving = s === 1 && [0, 3, 12].includes(id);
      o(
        fur,
        s * (waving ? 1.84 : 1.29),
        waving ? 2.41 : 1.57,
        0.53,
        0.4,
        0.45,
        0.4,
      );
      if (waving) o(coat, 1.63, 1.97, 0.32, 0.36, 0.57, 0.38, -0.63);
      if (uniform)
        for (let j = 0; j < 3; j++) button(s * 0.44, 1.42 + j * 0.38, 0.85);
      if (id === 0) o("#8f5031", s * 1.13, 1.76, -0.72, 0.55, 1.08, 0.64);
    }
    if (dress) {
      add("trunk", coat, 0, 1.17, 0, 1.52, 1.03, 1.27);
      belt(cream, 0.73, 1.54, 1.27);
      bow(0, 2.45, 1, id === 1 ? "#ee3734" : gold);
    } else belt(uniform ? gold : "#532f29", 1.38, 1.12, 0.96);
    if (id === 1) {
      add("block", ink, 0, 1.65, 1.22, 1.13, 0.72, 0.44);
      o("#92c5de", 0, 1.65, 1.48, 0.32, 0.32, 0.15);
      o(ink, 0, 1.65, 1.58, 0.21, 0.21, 0.12);
    }
    if (id === 2) {
      for (const s of sides) {
        add(
          "block",
          "#975132",
          s * 0.48,
          1.72,
          1.21,
          0.95,
          1.12,
          0.24,
          0,
          s * 0.32,
        );
        add("block", cream, s * 0.48, 2.23, 1.21, 0.88, 0.1, 0.21, 0, s * 0.32);
      }
    }
    if (id === 0 || id === 3) bow(0, 2.37, 0.94, id === 3 ? "#ceafff" : gold);
  } else if (id === 8 || id === 15) {
    const owl = id === 8;
    o(fur, 0, 1.68, 0, 1.47, 1.68, 1.28);
    o(cream, 0, 1.55, 0.63, 1.21, 1.42, 0.79);
    for (const s of sides) {
      o(fur, s * 1.61, 1.72, 0, 0.54, 1.29, 0.58, s * (owl ? 0.36 : 1.02));
      for (let k = -1; k <= 1; k++)
        o("#fa9623", s * 0.71 + k * 0.25, 0.28, 0.61, 0.26, 0.3, 0.69);
      if (owl)
        for (let k = 0; k < 3; k++)
          o(
            "#f2b469",
            s * (0.27 + 0.12 * k),
            1.95 - k * 0.42,
            1.37 - 0.08 * k,
            0.24,
            0.14,
            0.07,
            s * 0.44,
          );
    }
    if (owl) bow(0, 2.49, 1.11, coat);
    else {
      belt(coat, 2.52, 1.6, 1.42);
      o(coat, 0.97, 1.85, 1.09, 0.32, 1.01, 0.24, 0.45);
      o(gold, 1.26, 1.26, 1.26, 0.32, 0.13, 0.12, 0.45);
    }
  } else if (id === 14) {
    // Fawn with a spotted rump, four legs and dark hooves.
    o(fur, 0.35, 1.42, -0.23, 1.63, 0.99, 1.29);
    for (const s of sides)
      for (const k of sides) {
        o(fur, s * 0.91 + 0.39, 0.91, k * 0.64, 0.31, 0.89, 0.35);
        o(ink, s * 0.91 + 0.39, 0.26, k * 0.64, 0.33, 0.28, 0.38);
      }
    for (let j = 0; j < 3; j++)
      o(cream, 1.35 + j * 0.2, 1.51 + j * 0.12, 0.64 - j * 0.2, 0.14);
    o(cream, 1.96, 1.94, -0.63, 0.41, 0.55, 0.39, -0.7);
    o(fur, -0.19, 2.15, 0, 0.91, 1.13, 0.92);
    belt(coat, 2.33, 1.19, 1.08);
    o(gold, 0, 1.93, 1.11, 0.39);
  } else {
    const panda = id === 6,
      rabbit = id === 11,
      fox = id === 7;
    const radius = panda
      ? 1.61
      : id === 9
        ? 1.54
        : rabbit
          ? 1.01
          : fox
            ? 1.09
            : 1.29;
    const paws = panda || id === 10 ? ink : fox ? "#683528" : fur;
    if (fox)
      tail(
        [
          [1.1, 0.91, -0.42, 0.58],
          [1.75, 1.11, -0.47, 0.74],
          [2.22, 1.59, -0.46, 0.74],
          [2.43, 2.16, -0.5, 0.6],
          [2.43, 2.72, -0.49, 0.46],
          [2.31, 3.09, -0.5, 0.29],
        ],
        [fur, fur, fur, cream, cream, cream],
      );
    if (id === 4 || id === 10)
      tail(
        Array.from({ length: 9 }, (_, n) => [
          1.02 + 1.35 * Math.sin(n * 0.29),
          0.72 + n * 0.34,
          -0.48,
          id === 4 ? 0.26 : 0.46,
        ]),
        [fur, id === 4 ? cream : ink],
      );
    if (id === 5) o(cream, 1.58, 1.22, -0.5, 0.52, 0.68, 0.56, -0.69);
    if (id === 9)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        hat(
          j % 2 ? hair : "#ad6332",
          Math.sin(a) * 1.6,
          1.8 + Math.cos(a) * 1.32,
          -0.56,
          0.54,
          1.23,
          0.67,
          -a,
        );
      }
    o(id === 9 ? cream : fur, 0, 1.68, 0, radius, 1.55, 1.26);
    o(cream, 0, 1.56, 0.75, radius * 0.76, 1.21, 0.63);
    for (const s of sides) {
      const raised = s === -1 && [4, 6, 7].includes(id);
      const x = raised
        ? radius + 0.79
        : rabbit
          ? 0.44
          : id === 9
            ? 0.65
            : radius * 0.88;
      const y = raised ? 2.68 : rabbit ? 1.7 : 1.43;
      o(
        paws,
        s * (radius + 0.14),
        2.03,
        0.05,
        0.47,
        raised ? 1.12 : 0.79,
        0.61,
        raised ? s * -1.06 : s * 0.41,
      );
      o(paws, s * x, y, raised ? 0.58 : 1.01, 0.51, 0.56, 0.45);
      if (raised || panda) {
        o(rose, s * x, y - 0.08, raised ? 1.01 : 1.45, 0.22, 0.17, 0.075);
        for (let k = -1; k <= 1; k++)
          o(rose, s * x + k * 0.21, y + 0.19, raised ? 1 : 1.44, 0.079);
      }
      o(
        paws,
        s * radius * 0.61,
        0.51,
        0.49,
        rabbit ? 0.69 : 0.57,
        0.5,
        rabbit ? 1.15 : 0.82,
      );
      if (rabbit) o(rose, s * 0.62, 0.56, 1.55, 0.33, 0.27, 0.12);
    }
    if (fox || id === 10) {
      belt(coat, 2.38, 1.46, 1.36);
      o(coat, -0.79, 1.82, 1.33, 0.33, 0.95, 0.2, -0.48);
      button(-1.04, 1.37, 1.48);
    } else if (panda) {
      add("block", coat, 0, 1.19, 1.26, 1.88, 1.18, 0.64);
      add("block", "#603b20", 0, 1.72, 1.26, 2, 0.17, 0.7);
      add("block", gold, 0, 1.48, 1.61, 0.4, 0.39, 0.08);
    } else if (id === 4 || id === 5) {
      belt(coat, 2.39, 1.44, 1.32);
      if (id === 5) add("gem", coat, 0, 1.91, 1.38, 0.86, 0.72, 0.22);
      o(gold, 0, 1.97, 1.55, 0.29);
    } else bow(0, 2.18, 1.41, coat);
  }
  body.matrix.makeScale(0.94, 0.94, 0.94).setPosition(0, 0.61, 0);
  o(fur, 0, 3.95, 0, 2.05, 1.89, 1.73);
  if (human) {
    // Curls, a swept fringe and distinct accessories for each explorer.
    o(hair, 0, 4.99, -0.21, 2.16, 1.45, 1.86);
    for (const s of sides) {
      o(fur, s * 1.92, 3.77, 0.07, 0.38, 0.5, 0.36);
      o(hair, s * 1.82, 4.77, 0.19, 0.38, 0.82, 0.66);
      if ([1, 3, 12].includes(id))
        o(hair, s * 1.75, 3.65, -0.45, 0.69, 1.84, 0.95, s * 0.18);
    }
    for (let j = 0; j < 4; j++)
      o(
        hair,
        -1.32 + j * 0.78,
        5.47 + 0.26 * Math.sin(j),
        1.03,
        0.89,
        0.62,
        0.6,
        0.54,
      );
    if (id === 1)
      for (const j of sides)
        o("#e51c30", j * 0.58, 6.29, 0.87, 0.79, 0.57, 0.38, j * 0.36);
    if (id === 3) {
      curve("#a789ed", 0, 4.47, 0.12, 2.26, 2.18, 3.15, 0);
      for (const j of sides)
        o("#bb9af1", j * 2.05, 3.98, 0.26, 0.45, 0.78, 0.77);
    }
    if (id === 13) o(hair, 0, 3.01, 0.29, 1.81, 1.34, 1.38);
    if (id === 0 || id === 2) {
      o(coat, 0, 5.97, -0.2, 1.95, 0.83, 1.66);
      o(coat, 0.36, 5.85, 1.17, 1.9, 0.19, 1.41, -0.15);
      o(gold, 0, 6.78, -0.22, 0.21);
    }
  } else if (id === 9) {
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.38;
      hat(
        j % 2 ? "#6c3727" : "#a45a2c",
        Math.sin(a) * 2.06,
        4.01 + Math.cos(a) * 1.96,
        -0.43,
        0.56,
        1.64,
        0.65,
        -a,
      );
    }
  } else if (id === 15) {
    o(coat, 0, 5.33, -0.11, 2.01, 1.17, 1.62);
    o(coat, 0, 5.47, 0.24, 2.08, 0.37, 1.7);
    o(white, 0.23, 6.57, -0.05, 0.59);
  }
  for (const s of sides) {
    if ([4, 5, 7, 10].includes(id)) {
      const ear = id === 10 ? ink : fur;
      hat(ear, s * 1.48, 5.49, 0, 1.02, 2.56, 0.86, -s * 0.37);
      hat(
        id === 7 ? "#622c2a" : "#ffaca0",
        s * 1.54,
        5.46,
        0.42,
        0.67,
        1.76,
        0.52,
        -s * 0.37,
      );
    }
    if (id === 11) {
      o(fur, s * 0.96, 6.13, -0.26, 0.59, 1.63, 0.55, -s * 0.25);
      o("#ffadab", s * 0.97, 6.18, 0.07, 0.33, 1.26, 0.32, -s * 0.25);
    }
    if (id === 6) o("#262539", s * 1.48, 5.42, -0.22, 0.86, 0.82, 0.64);
    if (id === 14) {
      o(fur, s * 1.99, 5.04, 0.03, 0.51, 0.96, 0.42, -s * 0.92);
      o(ink, s * 1.08, 6.11, -0.2, 0.19, 0.94, 0.19, s * 0.19);
      o(ink, s * 1.45, 6.49, -0.22, 0.16, 0.76, 0.17, -s * 0.75);
      for (let j = 0; j < 3; j++)
        o(cream, s * (1.05 + j * 0.28), 4.86 - j * 0.18, 1.05, 0.12);
    }
    if (id === 8) {
      hat(fur, s * 1.32, 5.4, 0, 0.84, 1.56, 0.63, -s * 0.64);
      o(gold, s * 0.91, 4.14, 1.15, 1.13, 1.25, 0.62);
      o(cream, s * 0.91, 4.14, 1.36, 0.99, 1.08, 0.51);
    }
    if ([4, 5, 7, 10, 14, 15].includes(id))
      o(cream, s * 0.89, 3.37, 1.03, 1.16, 0.91, 0.7, s * 0.39);
    if (id === 15) o(white, s * 0.67, 3.93, 1.19, 0.98, 1.26, 0.62);
    if (id === 6 || id === 10)
      o("#292333", s * 0.89, 4.03, 1.35, 0.66, 0.85, 0.41, s * 0.57);
    if (id === 2) add("ring", ink, s * 0.88, 4.11, 1.72, 0.77, 0.76, 1.68);
    const z = [6, 10, 15, 8].includes(id) ? 1.92 : 1.69;
    if ([4, 7, 11, 14].includes(id)) {
      curve(ink, s * 0.9, 3.98, z, 0.42, 0.34, 1.39, 0);
    } else {
      const r = id === 8 ? 0.58 : 0.369;
      o(ink, s * 0.86, 4.05, z, r, r * 1.27, 0.21);
      o(white, s * 0.86 - 0.092, 4.23, z + 0.19, r * 0.39);
      o("#ffe2c6", s * 0.86 + 0.09, 3.91, z + 0.2, r * 0.15);
    }
    if (id !== 8) o(rose, s * 1.31, 3.49, 1.61, 0.29, 0.155, 0.102);
  }
  if (id === 2) o(ink, 0, 4.19, 1.72, 0.22, 0.083, 0.085);
  if (id === 8 || id === 15) {
    add("gem", "#ff9222", 0, 3.49, 2.04, 0.43, 0.51, 0.49);
  } else {
    if (!human || id === 13) {
      o(id === 13 ? fur : cream, 0, 3.24, 1.48, 1.04, 0.68, 0.49);
      if (!human)
        o(
          [4, 11].includes(id) ? "#ad4849" : ink,
          0,
          3.61,
          1.96,
          0.34,
          0.22,
          0.19,
        );
    }
    const z = human && id !== 13 ? 1.65 : 1.99;
    o(ink, 0, 3.1, z, 0.46, 0.34, 0.098);
    o("#ff787a", 0, 2.979, z + 0.09, 0.29, 0.17, 0.05);
  }
  const figurine = body.build();
  figurine.rotation.x = tilt;
  figurine.position.y = 0.92;
  obj.add(figurine);
  return obj;
}
