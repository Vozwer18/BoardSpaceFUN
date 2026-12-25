import * as T from "./assets/three.module.min.js";

// Cut the corners and crossing ends against the inner polygon, so adjoining
// surfaces meet even where the two horizontal paths join the sloping sides.
export function polygonTile(group, c, point, dimensions, color) {
  const { width, radius, halfAngle, spacing } = dimensions;
  const { x, z, angle } = point,
    half = width / 2,
    miter = half / Math.cos(halfAngle);
  const at = (a, s, d) => [
    x + s * Math.cos(a) + d * Math.sin(a),
    z + s * Math.sin(a) - d * Math.cos(a),
  ];
  let outline;
  if (c.path) {
    const edge = (side, dz) =>
      Math.abs(x) + spacing > radius - (width + Math.abs(z)) / Math.sqrt(3) &&
      Math.sign(x) === side
        ? side * (radius - (width + Math.abs(z + dz)) / Math.sqrt(3))
        : x + (side * spacing) / 2;
    outline = [
      [-1, -half],
      [1, -half],
      [1, half],
      [-1, half],
    ].map(([side, d]) => [edge(side, d), z + d]);
  } else if (c.corner) {
    const prev = angle - 2 * halfAngle;
    const tip = (d) => [x * (1 + d / radius), z * (1 + d / radius)];
    outline = [
      at(prev, -half * c.prevSpan, half),
      tip(miter),
      at(angle, half * c.span, half),
      at(angle, half * c.span, -half),
      tip(-miter),
      at(prev, -half * c.prevSpan, -half),
    ];
  } else
    outline = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([s, d]) => at(angle, s * half * c.span, d * half));
  const polygon = new T.Shape(
    outline.map(([u, v]) => new T.Vector2(x - u, v - z)),
  );
  const shape = new T.ExtrudeGeometry(polygon, {
    depth: 0.88,
    bevelSegments: 2,
    bevelThickness: 0.08,
    bevelSize: 0.055,
  });
  const tile = new T.Mesh(shape, new T.MeshLambertMaterial({ color }));
  tile.rotation.x = -Math.PI / 2;
  tile.rotation.z = Math.PI;
  tile.scale.set(0.967, 0.967, 1);
  tile.position.set(x, 0.07, z);
  group.add(tile);
}

// Local coordinates on the wooden playing surface. All garden details are
// instanced with the buildings, and baked once per ownership change.
export function landscape(kit, world, sides, width, crossing, spacing) {
  const add = kit.add.bind(kit);
  const box = (...a) => add("block", ...a);
  const oval = (color, x, z, y, rx, rz, h = 0.08) =>
    add("round", color, x, y, z, rx, h, rz);
  const ivory = "#ffedbc",
    gold = "#f8b847";
  const [grass, lawn, foliage, tip, water, foam, rail, bloom] = [
    [
      "#77b958",
      "#86c765",
      "#1a784d",
      "#92c936",
      "#1cacc5",
      "#90f8fc",
      "#ab5130",
      "#f25e70",
    ],
    [
      "#48a077",
      "#5cb67b",
      "#087354",
      "#8dcc40",
      "#0aa9b9",
      "#92fded",
      "#ae4221",
      "#ffb839",
    ],
    [
      "#6862b4",
      "#7871c1",
      "#6041a4",
      "#db6bf4",
      "#4264e0",
      "#89fffc",
      "#6a3899",
      "#fff1a1",
    ],
    [
      "#79ae60",
      "#8ebf6e",
      "#bc3757",
      "#ff91a8",
      "#16a596",
      "#a7ffe3",
      "#b42821",
      "#ff7063",
    ],
  ][world];
  const shade = world === 2 ? "#48428c" : "#47864e";
  const path = world === 2 ? "#d9c6ff" : "#f1d396";

  function tree(x, z, s, type = 0) {
    oval(shade, x + 0.18, z + 0.26, -0.55, 1.78 * s, 1.32 * s);
    add("trunk", "#713c27", x, 1.08 * s, z, 0.31 * s, 3.1 * s, 0.31 * s);
    if (world === 1) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        add(
          "leaf",
          i % 2 ? tip : foliage,
          x + Math.sin(a) * 1.18 * s,
          (3.12 - (i % 2) * 0.38) * s,
          z + Math.cos(a) * 1.18 * s,
          1.65 * s,
          0.36 * s,
          0.62 * s,
          -0.34,
          a - Math.PI / 2,
        );
      }
      add(
        "orb",
        "#feae24",
        x + 0.34 * s,
        2.3 * s,
        z + 0.35 * s,
        0.42 * s,
        0.43 * s,
        0.42 * s,
      );
    } else if (type === 1 && world !== 3) {
      for (let i = 0; i < 3; i++)
        add(
          "spire",
          i === 2 ? tip : foliage,
          x,
          s * (1.98 + i * 1.1),
          z,
          (1.68 - i * 0.32) * s,
          2.92 * s,
          (1.68 - i * 0.32) * s,
        );
    } else {
      for (const [dx, dy, dz, r, c] of [
        [0, 2.35, 0, 1.76, foliage],
        [0.88, 2.9, 0, 1.16, foliage],
        [-0.66, 3.18, 0.1, 1.31, tip],
        [0.1, 3.99, 0, 1.12, tip],
      ])
        add("leaf", c, x + dx * s, dy * s, z + dz * s, r * s, r * s, r * s);
    }
  }
  function flowers(x, z, s = 1) {
    oval(shade, x, z, -0.54, 1.87 * s, 1 * s);
    for (let i = -1; i <= 1; i++) {
      add("leaf", "#2e8441", x + i * s, 0.02, z, 0.92 * s, 0.82 * s, 0.76 * s);
      for (let j = -1; j <= 1; j++)
        add(
          "orb",
          [bloom, "#fff6d6", "#ffac2b"][(i + j + 2) % 3],
          x + (i + j * 0.35) * s,
          (0.76 - Math.abs(j) * 0.12) * s,
          z + 0.25 * j * s,
          0.29 * s,
          0.28 * s,
          0.29 * s,
        );
    }
  }
  function lantern(x, z) {
    oval("#633f26", x, z, -0.19, 0.43, 0.43, 0.83);
    add("trunk", "#34413a", x, 0.92, z, 0.14, 2.66, 0.14);
    add("round", gold, x, 2.08, z, 0.44, 0.18, 0.44);
    add("orb", "#fff6b5", x, 2.55, z, 0.47, 0.63, 0.47);
    add("spire", rail, x, 3.22, z, 0.73, 0.65, 0.73);
    add("orb", gold, x, 3.6, z, 0.16, 0.24, 0.16);
  }
  function pool(x, z, w, d) {
    for (const [r, h, col] of [
      [1, -0.38, path],
      [0.968, -0.28, ivory],
      [0.918, -0.18, "#236276"],
      [0.89, -0.08, water],
      [0.77, 0.015, world === 2 ? "#5c97fb" : "#39c9d6"],
    ]) {
      oval(col, x, z, h, w * r, d * r, 0.1);
    }
    for (let j = -1; j <= 1; j += 2) {
      for (let i = 0; i < 4; i++) {
        const u = (0.18 + i * 0.124) * j;
        box(
          foam,
          x + w * u,
          0.097,
          z + Math.sin(1 + i * 2) * d * 0.47 * j,
          Math.min(w * 0.19, 2.48),
          0.045,
          0.12,
        );
      }
      for (let i = 0; i < 3; i++) {
        const u = x + j * (0.39 * w + i * 0.57),
          v = z + j * (0.41 * d - i * 0.48);
        oval("#43914d", u, v, 0.15, 0.47, 0.41);
        if (i === 1) add("orb", bloom, u, 0.33, v, 0.34, 0.27, 0.34);
      }
    }
  }
  function fountain(x, z, s) {
    for (const [r, h, d, c] of [
      [2.73, 0.21, 0.39, ivory],
      [2.46, 0.46, 0.16, gold],
      [2.33, 0.58, 0.14, water],
      [1.12, 0.83, 0.46, ivory],
    ])
      oval(c, x, z, h * s, r * s, r * s, d * s);
    if (world === 2) {
      add("gem", "#7dfbff", x, 3 * s, z, 1.18 * s, 2.25 * s, 1.18 * s);
      add("orbit", gold, x, 2.82 * s, z, 1.87 * s, 1.87 * s, 1.87 * s, 0.42);
    } else {
      add("trunk", ivory, x, 1.5 * s, z, 0.55 * s, 1.58 * s, 0.55 * s);
      oval(ivory, x, z, 2.2 * s, 1.54 * s, 1.54 * s, 0.4 * s);
      oval(foam, x, z, 2.49 * s, 1.32 * s, 1.32 * s, 0.19 * s);
      add("orb", foam, x, 3.19 * s, z, 0.22 * s, 1.36 * s, 0.22 * s);
      for (const j of [-1, 1]) {
        add(
          "orb",
          foam,
          x + 0.54 * j * s,
          3.04 * s,
          z,
          0.24 * s,
          0.81 * s,
          0.24 * s,
          -j * 0.55,
        );
        add(
          "orb",
          foam,
          x + 1.16 * j * s,
          3.36 * s,
          z,
          0.2 * s,
          0.21 * s,
          0.2 * s,
        );
        add(
          "arc",
          foam,
          x + j * 1.26 * s,
          1.12 * s,
          z,
          0.88 * s,
          1.57 * s,
          0.99 * s,
        );
      }
    }
  }
  // Arched footbridges with separate planks, posts, and gilt finials.
  function bridge(x, z, angle, length) {
    const point = (u, v) => [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      z + u * Math.sin(angle) + v * Math.cos(angle),
    ];
    for (let i = -5; i <= 5; i++) {
      const [a, b] = point((i * length) / 11, 0);
      const h = 0.4 + 1.13 * (1 - (i / 5) ** 2);
      box(
        i % 2 ? "#e38747" : "#f9af62",
        a,
        h,
        b,
        length / 11 + 0.03,
        0.35,
        3.24,
        (-0.82 * i) / length,
        -angle,
      );
      for (const side of [-1, 1]) {
        const [px, pz] = point((i * length) / 11, side * 1.63);
        box(
          rail,
          px,
          h + 0.85,
          pz,
          length / 11 + 0.12,
          0.28,
          0.27,
          (-0.82 * i) / length,
          -angle,
        );
        if (i % 2) {
          box(rail, px, h + 0.42, pz, 0.33, 1.53, 0.33, 0, -angle);
          add("orb", gold, px, h + 1.25, pz, 0.24, 0.25, 0.24);
        }
      }
    }
  }
  // Inlaid grass with cut ends inside the polygon.
  for (let i = -14; i <= 14; i++) {
    const z = i * 2.4;
    const x =
      sides === 6
        ? 37.3 - 0.578 * Math.abs(z)
        : Math.min(30.6 - 0.325 * z, (z + 35.2) * 1.376);
    if (x > 1 && z < (sides === 6 ? 31 : 28))
      box(i % 2 ? grass : lawn, 0, -0.66, z, 2 * x, 0.09, 2.41);
  }
  if (sides === 5) {
    // The circular clearing is deliberately left clear for the dice.
    for (const [r, h, c] of [
      [16.9, -0.47, shade],
      [16.54, -0.4, gold],
      [16.2, -0.34, ivory],
      [15.91, -0.26, lawn],
      [14.9, -0.17, grass],
      [14.63, -0.09, lawn],
    ])
      oval(c, 0, 0, h, r, r);
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      add(
        "gem",
        i % 5 === 0 ? gold : ivory,
        Math.sin(a) * 15.43,
        0.042,
        Math.cos(a) * 15.43,
        0.33,
        0.16,
        0.6,
        0,
        a,
      );
    }
    pool(0, -23, 10.3, 5.07);
    fountain(0, -22.6, 1.18);
    for (const j of [-1, 1]) {
      pool(j * 22.5, 0.6, 5.6, 12.6);
      bridge(22.7 * j, 0.4, 0.24 * j, 12.6);
      for (const [x, z, s, t] of [
        [11, -20, 1, 1],
        [14, -18, 0.91, 0],
        [17.5, -15.4, 1.13, 1],
        [21, -13, 0.87, 0],
        [26.8, -8.5, 0.86, 1],
        [28.6, -5, 0.67, 0],
        [24, 11, 0.82, 1],
        [21, 14.7, 0.92, 0],
        [18.5, 18.7, 1, 1],
        [15.7, 20.7, 0.77, 0],
      ]) {
        tree(x * j, z, s, t);
      }
      for (const [x, z] of [
        [13, -14],
        [18, -11],
        [19, 11],
        [13, 20.5],
        [8, 22.3],
        [3, 23.4],
      ])
        flowers(j * x, z, 1.12);
      for (const [x, z] of [
        [15.9, -2],
        [15.9, 3.2],
        [11.4, 19.6],
        [9, -17],
      ])
        lantern(x * j, z);
      for (let i = 0; i < 7; i++)
        box(
          path,
          j * (1.68 + i * 1.72),
          -0.5,
          20.6 - i * i * 0.081,
          1.59,
          0.16,
          1.53,
          0,
          j * i * 0.075,
        );
    }
    add("gem", gold, 0, 0.28, 23.35, 1.08, 0.76, 1.18);
  } else {
    for (const j of [-1, 1]) {
      const z = j * 24;
      const pathZ = j * crossing[0].z,
        span = crossing.length * spacing;
      box("#874429", 0, -0.12, pathZ, span, 0.68, width + 0.62);
      for (const u of [-1, 1]) {
        const railZ = pathZ + u * (width / 2 + 0.19);
        box(gold, 0, 0.28, railZ, span, 0.34, 0.24);
        for (const tile of crossing)
          oval(ivory, tile.x, railZ, 0.46, 0.23, 0.23, 0.4);
      }
      pool(0, z, 18.7, 6.53);
      fountain(0, z, 1.04);
      box(gold, 0, -0.38, pathZ - j * (width / 2 + 1.15), span - 6, 0.09, 0.14);
      for (const k of [-1, 1]) {
        bridge(k * 12.5, z, Math.PI / 2 + 0.4 * k * j, 11.8);
        for (const [x, d, s, t] of [
          [18, -2, 0.75, 1],
          [20, -0.4, 0.93, 0],
          [22, 2, 0.8, 1],
          [18.4, 3.35, 0.64, 0],
        ])
          tree(k * x, z + d, s, t);
        flowers(k * 17, z + 4, 0.83);
        flowers(k * 21, z + 4.8, 0.93);
        lantern(k * 9.1, z + 4.7);
        for (let a = 0; a < 3; a++)
          add(
            "gem",
            a === 1 ? ivory : gold,
            k * (20 + a * 2.67),
            -0.27,
            j * 1.5,
            0.55,
            0.28,
            1.18,
          );
      }
    }
  }
}
