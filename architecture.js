import * as T from "./assets/three.module.min.js";

import { district } from "./districts.js";

// A 6 × 6 plot, facing the positive Z axis. All parts share instanced geometry.
const shapes = {
  pennant: new T.ConeGeometry(0.5, 1, 3).rotateZ(Math.PI),
  orb: new T.SphereGeometry(1, 16, 10),
  gem: new T.OctahedronGeometry(1),
  ring: new T.TorusGeometry(1, 0.066, 6, 36),
  orbit: new T.TorusGeometry(1, 0.055, 6, 32).rotateX(1.24),
  arc: new T.TorusGeometry(1, 0.095, 6, 28, Math.PI),
  round: new T.CylinderGeometry(1, 1, 1, 22),
  block: new T.BoxGeometry(),
  leaf: new T.DodecahedronGeometry(1, 0),
  trunk: new T.CylinderGeometry(0.8, 1, 1, 9),
  spire: new T.ConeGeometry(1, 1, 10),
  hip: new T.CylinderGeometry(0.52, 0.88, 1, 4).rotateY(Math.PI / 4),
  dome: new T.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
};
export class Kit {
  constructor() {
    this.groups = new Map();
    this.matrix = new T.Matrix4();
  }
  add(shape, color, x, y, z, w, h, d, rz = 0, ry = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, ry, rz));
    m.scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
      .premultiply(this.matrix);
    if (!this.groups.has(shape)) this.groups.set(shape, []);
    this.groups.get(shape).push([m, color]);
  }
  build() {
    const result = new T.Group();
    const mat = new T.MeshLambertMaterial();
    for (const [key, list] of this.groups) {
      const obj = new T.InstancedMesh(shapes[key], mat, list.length);
      list.forEach(([m, c], i) => {
        obj.setMatrixAt(i, m);
        obj.setColorAt(i, new T.Color(c));
      });
      result.add(obj);
    }
    return result;
  }
  bunting(x, z, w, level, angle) {
    // Poles stand on the same plot as the fee badge. Hang each flag from
    // the midpoint of its own span of the sagging cord.
    this.matrix
      .makeRotationY(angle)
      .scale(new T.Vector3(w, w, w))
      .setPosition(x, 0.53, z);
    const height = level === null ? 0.47 : 0.66 + 0.095 * level;
    for (const side of [-1, 1]) {
      const px = side * 0.35;
      this.add("round", "#774120", px, height / 2, 0, 0.014, height, 0.014);
      this.add("round", "#e69929", px, 0.033, 0, 0.041, 0.066, 0.041);
      this.add("orb", "#ffc63c", px, height, 0, 0.035, 0.035, 0.035);
    }
    const color = [
      "#fa2931",
      "#ffbb0b",
      "#187eea",
      "#ef2954",
      "#12ab69",
      "#ffbb0b",
      "#fa2931",
    ];
    const y = (x) => height - 0.1 + 0.68 * x * x;
    color.forEach((shade, i) => {
      const px = (i - 3) * 0.1;
      const left = y(px - 0.05),
        right = y(px + 0.05),
        mid = (left + right) / 2;
      const tilt = Math.atan2(right - left, 0.1);
      this.add("block", "#663628", px, mid, 0, 0.115, 0.016, 0.018, tilt);
      this.add(
        "pennant",
        shade,
        px + 0.072 * Math.sin(tilt),
        mid - 0.072 * Math.cos(tilt),
        0,
        0.106,
        0.15,
        0.057,
        tilt,
      );
    });
    this.matrix.identity();
  }
  // Raised rows of tiles follow the tapered faces of the hip roof.
  roofTiles(x, y, z, w, d, h, accent) {
    for (let row = 1; row <= 5; row++) {
      const t = row / 6,
        k = 0.622 - 0.255 * t;
      for (const side of [-1, 1]) {
        this.add(
          "block",
          accent,
          x,
          y + h * t,
          z + side * d * k,
          w * 2 * k,
          0.043,
          0.064,
        );
        this.add(
          "block",
          accent,
          x + side * w * k,
          y + h * t,
          z,
          0.064,
          0.043,
          d * 2 * k,
        );
      }
    }
  }
  plot(c, x, z, s, angle) {
    this.matrix
      .makeRotationY(angle)
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, 0.53, z);
    if (map !== 0) return district(this, c, map);
    const b = (...args) => this.add("block", ...args);
    const garden = c.type === "city" && c.level === 0;
    const resort = c.type === "resort";
    const family = c.family;
    const stone = "#e3c699",
      ivory = "#fff0c6",
      wood = "#653c28",
      leaf = "#57952f";
    b(stone, 0, 0.09, 0, 6, 0.18, 6);
    b(garden ? "#94c64d" : "#e8d3ae", 0, 0.21, 0, 5.85, 0.1, 5.85);
    const bush = (x, z, r = 0.45) => {
      this.add("leaf", leaf, x, 0.32 + r * 0.45, z, r, r * 0.86, r);
      this.add(
        "leaf",
        "#ff7084",
        x + 0.08,
        0.36 + r,
        z,
        r * 0.45,
        0.16,
        r * 0.37,
      );
    };
    const tree = (x, z, pine = false, h = 1) => {
      this.add("trunk", wood, x, 0.88 * h, z, 0.12, 1.46 * h, 0.12);
      if (pine) {
        for (let i = 0; i < 3; i++)
          this.add(
            "spire",
            ["#285634", "#357744", "#6d9d3c"][i],
            x,
            (1.45 + i * 0.71) * h,
            z,
            0.68 - i * 0.1,
            1.85 * h,
            0.68 - i * 0.1,
          );
      } else {
        for (const [dx, dy, dz, color] of [
          [0, 0, 0, "#468738"],
          [-0.36, 0.12, 0.23, "#79ae28"],
          [0.25, 0.52, 0.12, "#adcb35"],
        ])
          this.add(
            "leaf",
            color,
            x + dx,
            (1.97 + dy) * h,
            z + dz,
            0.81,
            0.85 * h,
            0.73,
          );
      }
    };
    if (garden) {
      tree(1.68, -1.6, family === 2 || family === 5);
      if (family === 3) tree(-1.8, -1.45, false, 0.79);
      for (const i of [-1, 1]) {
        b(wood, i * 2.68, 0.6, -0.5, 0.14, 0.14, 4);
        for (const z of [-2.55, -0.5, 1.5])
          b(wood, i * 2.68, 0.58, z, 0.19, 0.73, 0.19);
        bush(i * 2, 2);
      }
      b("#c57736", -0.8, 0.62, 1.68, 1.8, 0.18, 0.5);
      b("#97542c", -0.8, 0.96, 1.43, 1.8, 0.45, 0.15);
      for (const i of [-1, 1])
        b(wood, -0.8 + i * 0.68, 0.4, 1.7, 0.15, 0.34, 0.4);
      b("#374035", -2, 1.3, -0.3, 0.11, 2.1, 0.11);
      b("#ffdc78", -2, 2.48, -0.3, 0.45, 0.55, 0.45);
      this.add("spire", "#263831", -2, 2.9, -0.3, 0.45, 0.36, 0.45);
      return;
    }
    const hotel = !resort && c.level === 4;
    const floors = resort ? Math.min(c.stone + 1, 3) : Math.min(c.level, 3);
    const walls = [
      "#bb5d39",
      "#f1cc99",
      "#995232",
      "#fff1cf",
      ["", "#ba4731", "#eeae42", "#5788a4", "#ecb867"][c.level],
      "#fff0ce",
    ];
    const wall = walls[family];
    const roof = [
      "#bf4f29",
      "#424f66",
      "#913d27",
      "#d96731",
      "#344655",
      "#743823",
    ][family];
    const timber = family === 5 || family === 2;
    const front = (cx, cz, width, depth, n) => {
      const top = 0.31 + 1.36 * n;
      const z = cz + depth / 2;
      b(wall, cx, (0.31 + top) / 2, cz, width, top - 0.31, depth);
      for (let i = 0; i < n; i++) {
        const y = 0.31 + i * 1.36;
        b(
          timber ? wood : ivory,
          cx,
          y + 0.05,
          cz,
          width + 0.14,
          0.13,
          depth + 0.13,
        );
        for (const side of [-1, 1]) {
          b(
            timber ? wood : ivory,
            cx + side * (width / 2 - 0.06),
            y + 0.69,
            z,
            0.15,
            1.36,
            0.13,
          );
          const wx = cx + side * width * 0.31;
          b(ivory, wx, y + 0.74, z + 0.06, 0.75, 0.99, 0.09);
          b("#2f4953", wx, y + 0.74, z + 0.12, 0.56, 0.8, 0.07);
          b("#ffd981", wx - 0.105, y + 0.74, z + 0.16, 0.21, 0.73, 0.03);
          b(ivory, wx, y + 0.8, z + 0.17, 0.62, 0.054, 0.04);
          b("#56943b", wx, y + 0.32, z + 0.2, 0.82, 0.19, 0.27);
          for (const j of [-1, 0, 1])
            this.add(
              "orb",
              j === 0 ? "#ffca43" : "#ff5471",
              wx + 0.24 * j,
              y + 0.44,
              z + 0.31,
              0.13,
              0.12,
              0.14,
            );
          b(wood, wx, y + 0.21, z + 0.22, 0.83, 0.09, 0.33);
          for (const k of [-1, 1])
            b(
              "#394652",
              cx + side * (width / 2 + 0.02),
              y + 0.76,
              cz + k * depth * 0.24,
              0.065,
              0.78,
              0.51,
            );
          if (family === 5)
            b(wood, cx + side * 0.61, y + 0.69, z + 0.09, 0.1, 1.36, 0.11);
        }
        if (i === 0) {
          b(ivory, cx, y + 0.62, z + 0.1, 0.91, 1.24, 0.16);
          b("#244536", cx, y + 0.59, z + 0.2, 0.7, 1.18, 0.11);
          b("#ffdb96", cx, y + 0.92, z + 0.265, 0.48, 0.31, 0.04);
          this.add(
            "orb",
            "#ffb343",
            cx + 0.21,
            y + 0.52,
            z + 0.28,
            0.07,
            0.07,
            0.07,
          );
          if (!resort) {
            b(ivory, cx, y + 0.02, z + 0.46, 1.32, 0.16, 0.62);
            b("#c7a384", cx, y + 0.12, z + 0.33, 1.16, 0.12, 0.43);
            if (!hotel)
              for (let k = -3; k <= 3; k++) {
                const shade =
                  k % 2 ? ivory : family === 1 ? "#335576" : "#bb302d";
                b(shade, cx + k * 0.19, y + 1.23, z + 0.35, 0.19, 0.12, 0.77);
                this.add(
                  "orb",
                  shade,
                  cx + k * 0.19,
                  y + 1.16,
                  z + 0.69,
                  0.099,
                  0.12,
                  0.09,
                );
              }
          }
        } else {
          b("#405560", cx, y + 0.7, z + 0.08, 0.62, 0.84, 0.11);
          if (family === 2 || hotel)
            b(wood, cx, y + 0.36, z + 0.25, width + 0.3, 0.34, 0.52);
        }
      }
      b(ivory, cx, top, cz, width + 0.35, 0.18, depth + 0.28);
      if ([1, 3].includes(family)) {
        this.add(
          "hip",
          roof,
          cx,
          top + 0.58,
          cz,
          width * 0.92,
          1.11,
          depth * 0.94,
        );
        this.roofTiles(
          cx,
          top + 0.025,
          cz,
          width * 0.92,
          depth * 0.94,
          1.11,
          family === 1 ? "#57647b" : "#b3411f",
        );
        if (family === 1)
          for (const j of [-1, 1]) {
            const x = cx + j * width * 0.25;
            b("#203e58", x, top + 0.45, z + 0.032, 0.4, 0.51, 0.08);
            b("#ffcf81", x, top + 0.47, z + 0.08, 0.21, 0.35, 0.055);
            b(roof, x, top + 0.84, z - 0.16, 0.83, 0.12, 0.69);
            b(
              ivory,
              cx + j * width * 0.25,
              top + 0.41,
              z - 0.25,
              0.6,
              0.75,
              0.52,
            );
          }
      } else {
        const slope = family === 2 ? 0.47 : 0.73;
        const rise = (width / 2) * slope;
        for (let k = 0; k < 7; k++)
          b(
            wall,
            cx,
            top + (rise * (k + 0.5)) / 7,
            cz,
            width * (1 - k / 7),
            rise / 7 + 0.01,
            depth,
          );
        for (const side of [-1, 1])
          b(
            roof,
            cx + (side * width) / 4,
            top + rise / 2 + 0.08,
            cz,
            (width / 2) * Math.hypot(1, slope) + 0.46,
            0.22,
            depth + 0.55,
            -side * Math.atan(slope),
          );
        for (const side of [-1, 1]) {
          for (let j = 1; j < 7; j++) {
            const u = j / 7;
            b(
              family === 4 ? "#69748a" : "#732e20",
              cx + side * u * width * 0.5,
              top + rise * (1 - u) + 0.22,
              cz,
              0.083,
              0.066,
              depth + 0.55,
            );
          }
          b(
            ivory,
            cx + (side * width) / 4,
            top + rise / 2 + 0.08,
            z + 0.28,
            (width / 2) * Math.hypot(1, slope) + 0.46,
            0.13,
            0.09,
            -side * Math.atan(slope),
          );
        }
        b(roof, cx, top + rise + 0.21, cz, 0.25, 0.17, depth + 0.6);
        if (family === 0) {
          for (let j = -3; j <= 3; j++) {
            const hh = rise * (1 - Math.abs(j) / 4) + 0.3;
            b(
              wall,
              cx + (j * width) / 7,
              top + hh / 2,
              z + 0.21,
              width / 7,
              hh,
              0.2,
            );
            b(
              ivory,
              cx + (j * width) / 7,
              top + hh,
              z + 0.21,
              width / 7 + 0.04,
              0.15,
              0.3,
            );
          }
        }
        b(ivory, cx, top + 0.47, z + 0.31, 0.66, 0.79, 0.13);
        b("#35444d", cx, top + 0.46, z + 0.39, 0.43, 0.57, 0.08);
      }
      b(wall, cx + width * 0.27, top + 1, cz - 0.64, 0.52, 1.55, 0.5);
      b(roof, cx + width * 0.27, top + 1.8, cz - 0.64, 0.66, 0.18, 0.63);
    };
    front(
      0,
      resort ? -1 : -0.36,
      hotel || (resort && c.stone > 1) ? 4.7 : 3.8,
      resort ? 2.95 : 3.56,
      floors,
    );
    if (resort) {
      b(ivory, 0, 0.32, 1.68, 4.9, 0.18, 2.2);
      b("#20cbd0", 0, 0.43, 1.68, 4.5, 0.06, 1.87);
      b("#8df5ed", -0.6, 0.47, 2.23, 2.5, 0.02, 0.1);

      if (c.stone === 0) {
        b(wood, -1.35, 0.55, 1.9, 0.48, 0.12, 1.65);
        this.add("trunk", wood, 1.68, 0.96, 1.4, 0.047, 1.25, 0.047);
        this.add("spire", ivory, 1.68, 1.68, 1.4, 0.76, 0.45, 0.76);
      }
      if (c.stone >= 1) {
        tree(-2.55, -1, true, 1.24);
        b(wall, -2, 1.06, 0.7, 1.37, 1.58, 1.84);
        this.add("hip", roof, -2, 2.18, 0.7, 1.36, 0.73, 1.74);
        b("#374640", -2, 1, 1.63, 0.68, 1.23, 0.1);
      }
      if (c.stone === 3) {
        for (const side of [-1, 1]) {
          const x = side * 2.41;
          this.add("trunk", wood, x, 1.97, 1.4, 0.1, 3.31, 0.1);
          for (let a = 0; a < 6; a++)
            this.add(
              "leaf",
              a % 2 ? "#509a29" : "#87b52f",
              x + Math.cos(a) * 0.53,
              3.65,
              1.4 + Math.sin(a) * 0.53,
              0.84,
              0.24,
              0.22,
              0,
              -a,
            );
        }
      }

      if (c.stone >= 2)
        for (const x of [-1.8, -0.65, 0.65, 1.8])
          b(ivory, x, 1.64, 0.94, 0.22, 2.9, 0.26);
      if (c.stone === 3) {
        this.add("trunk", ivory, 0, 5.48, -0.83, 1.15, 1.95, 1.15);
        this.add("dome", "#e38242", 0, 6.45, -0.83, 1.11, 1.13, 1.11);
        this.add("spire", "#ffc23d", 0, 7.76, -0.83, 0.18, 0.68, 0.18);
      }
    } else {
      b(ivory, 0, 0.29, 2.23, 1.25, 0.14, 1.47);
      if (hotel) {
        b("#433123", 0, 1.69, 1.86, 2.5, 0.5, 0.74);
        // Legible raised HOTEL sign even in the inspection camera.
        const letters = [
          "101101111101101",
          "111101101101111",
          "111010010010010",
          "111100110100111",
          "100100100100111",
        ];
        letters.forEach((glyph, i) =>
          [...glyph].forEach((v, k) => {
            if (v === "1")
              b(
                "#ffd54f",
                (i * 4 + (k % 3) - 9) * 0.107,
                1.69 + (2 - Math.floor(k / 3)) * 0.082,
                2.25,
                0.098,
                0.08,
                0.045,
              );
          }),
        );
        for (const x of [-1, 1]) b(ivory, x, 0.97, 2, 0.18, 1.46, 0.18);
      }
    }
    for (const i of [-1, 1]) bush(i * 2.35, 1.96, 0.61);
    tree(2.4, -1.9, true, 0.99);
  }
}
