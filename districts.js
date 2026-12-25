// Each vignette is built on the same six-unit plinth as the European plots.
const gold = "#ffc34c",
  cream = "#fff2ce",
  snow = "#f3faff",
  wood = "#653324",
  ink = "#273345",
  red = "#b52d1c",
  pool = "#37c8ce",
  pink = "#ff6c96",
  leaf = "#669327";
const both = [-1, 1];
const tau = 2 * Math.PI;
function circle(n, fn) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n;
    fn(Math.sin(a), Math.cos(a), a, i);
  }
}

export function district(kit, c, map) {
  const part = kit.add.bind(kit);
  const b = (...args) => part("block", ...args);
  const disk = (color, x, y, z, r, h) => part("round", color, x, y, z, r, h, r);
  const stone = c.stone,
    f = c.family,
    resort = c.type === "resort";
  const magic = map === 2,
    china = map === 3;
  const hotel = !resort && c.level === 4;
  const floors = resort ? Math.min(3, stone + 1) : Math.min(c.level, 3);
  const ground = magic
    ? resort
      ? "#70619a"
      : ["#77aa49", "#7ca9ac", "#9bceff", "#655598", "#4c3640", "#aad8f6"][f]
    : resort
      ? china
        ? pool
        : "#ffe3ab"
      : !china && f === 3
        ? pool
        : china && f === 3
          ? "#da9a58"
          : "#8eb745";
  b(magic ? "#45415d" : "#bc864d", 0, 0.14, 0, 6, 0.28, 6);
  b(magic ? gold : cream, 0, 0.285, 0, 6.03, 0.07, 6.03);
  b(ground, 0, 0.36, 0, 5.95, 0.12, 5.95);
  const bush = (x, z, color = pink) => {
    part("leaf", leaf, x, 0.66, z, 0.52, 0.42, 0.45);
    for (const j of both)
      part("leaf", color, x + j * 0.2, 0.92, z + 0.05 * j, 0.19, 0.19, 0.2);
  };
  function tree(x, z, kind) {
    const palm = kind === "palm",
      pine = kind === "pine";
    part("trunk", wood, x, 1.65, z, 0.14, 2.55, 0.14);
    if (palm) {
      circle(7, (dx, dz, a, i) =>
        part(
          "leaf",
          i % 2 ? leaf : "#89c139",
          x + dx * 0.59,
          2.94,
          z + dz * 0.59,
          0.99,
          0.21,
          0.31,
          -0.28,
          Math.PI / 2 - a,
        ),
      );
      disk("#bb6421", x, 2.7, z, 0.27, 0.24);
    } else if (pine) {
      for (let j = 0; j < 3; j++) {
        let r = 0.87 - 0.15 * j;
        part("spire", "#22674d", x, 1.8 + j * 0.73, z, r, 1.85, r);
        if (magic)
          part("spire", snow, x, 2.1 + j * 0.73, z, r * 0.86, 1.45, r * 0.86);
      }
    } else {
      const colors =
        kind === "cherry"
          ? ["#ee6b94", "#ffacc4", "#ffd0cd"]
          : kind === "gold"
            ? ["#e77a11", gold, "#ffe15b"]
            : ["#397235", leaf, "#a0c834"];
      for (let i = 0; i < 3; i++)
        part(
          "leaf",
          colors[i],
          x + (i === 0 ? -0.46 : i === 1 ? 0.47 : 0),
          2.57 + i * 0.41,
          z + i * 0.16,
          0.83,
          0.78,
          0.79,
        );
      if (kind === "willow")
        circle(9, (dx, dz, a, i) =>
          part(
            "leaf",
            colors[i % 3],
            x + dx * 0.86,
            2.17,
            z + dz * 0.84,
            0.22,
            1.28 - (i % 3) * 0.23,
            0.25,
          ),
        );
    }
  }
  function steps(y, z, material = cream) {
    for (let i = 0; i < 4; i++)
      b(
        material,
        0,
        0.43 + ((y - 0.43) * (4 - i)) / 8,
        z + i * 0.29,
        1.22,
        ((y - 0.43) * (4 - i)) / 4 + 0.04,
        0.33,
      );
  }
  function gate(x, y, z, scale = 1, color = wood) {
    b(gold, x, y + 0.51 * scale, z, 0.78 * scale, 1.03 * scale, 0.15);
    b(color, x, y + 0.49 * scale, z + 0.08, 0.62 * scale, scale, 0.12);
    part("arc", gold, x, y + scale, z + 0.07, 0.38 * scale, 0.33 * scale, 0.48);
    part("dome", color, x, y + scale, z, 0.33 * scale, 0.33 * scale, 0.15);
    disk(gold, x + 0.16 * scale, y + 0.5 * scale, z + 0.17, 0.065, 0.12);
  }
  function sign(z, y) {
    b(gold, 0, y, z, 2.04, 0.55, 0.32);
    b("#512437", 0, y, z + 0.09, 1.96, 0.46, 0.21);
    for (let i = -2; i <= 2; i++)
      part("gem", gold, 0.34 * i, y, z + 0.21, 0.12, 0.18, 0.075);
  }
  if (magic && resort) {
    shrine(part, stone, disk, b);
    return;
  }
  if (magic) {
    const trim = [gold, "#ad94fa", gold, gold, "#ff7821", "#cefbff"][f];
    const wall = ["#a7622c", "#e8caff", cream, "#775da5", "#524252", "#b7daff"][
      f
    ];
    const roof = [
      "#ce243c",
      "#7942cd",
      "#3574cd",
      "#3b249c",
      "#302331",
      "#2172bb",
    ][f];
    const crystal = (x, z, h, color) =>
      part("gem", color, x, 0.41 + h / 2, z, h * 0.24, h, h * 0.22, 0.09 * x);
    if (f === 0) tree(-1.85, -1.61);
    if (f === 1 || f === 5) {
      for (const j of both) {
        crystal(j * 2.19, -1.6, 2.79, "#50dcff");
        crystal(j * 2.46, -0.9, 1.76, f === 1 ? "#c084ff" : snow);
      }
      if (f === 5) tree(-2, 1.1, "pine");
    }
    if (f === 2)
      circle(16, (x, z, a, i) =>
        part(
          "orb",
          i % 2 ? snow : "#d3e8ff",
          x * 2.45,
          0.61,
          z * 2.44,
          0.77,
          0.53 + (i % 3) * 0.13,
          0.74,
        ),
      );
    if (f === 3 || f === 4) {
      for (const s of both) {
        crystal(s * 2.15, -1.87, 2.32, roof);
        crystal(s * 2.43, -1.47, 1.33, f === 4 ? "#ff561c" : "#b664ff");
        if (f === 4)
          b("#ff6d0f", s * 1.7, 0.43, 0, 0.19, 0.045, 5.4, 0, s * 0.23);
      }
    }
    for (const j of both)
      bush(j * 2.14, 2, f === 4 ? "#ff7216" : f === 5 ? snow : "#e083ff");
    disk(cream, 0, 0.47, 0, 1.86, 0.12);
    disk(
      f === 4 ? "#f65a18" : f === 0 ? "#acce53" : "#6197ee",
      0,
      0.54,
      0,
      1.7,
      0.04,
    );
    circle(8, (x, z) =>
      part("gem", snow, x * 1.46, 0.6, z * 1.46, 0.11, 0.13, 0.11),
    );
    function tower(x, z, r, h) {
      const y = 0.53 + h;
      disk(wall, x, 0.53 + h / 2, z, r, h);
      disk(trim, x, y, z, r * 1.08, 0.17);
      disk(roof, x, y - 0.16, z, r * 1.05, 0.11);
      circle(8, (dx, dz) => {
        part(
          "gem",
          gold,
          x + dx * r * 1.04,
          y - 0.2,
          z + dz * r * 1.04,
          0.088,
          0.17,
          0.088,
        );
      });
      disk(roof, x, 0.65, z, r * 1.04, 0.16);
      for (let j = 0; j < Math.round(h / 1.38); j++) {
        const wy = y - 0.69 - j * 1.35;
        circle(r > 1 ? 8 : 5, (dx, dz, a) => {
          b(roof, x + dx * r, wy, z + dz * r, 0.46, 0.82, 0.09, 0, a);
          b(
            "#ffe077",
            x + dx * (r + 0.05),
            wy,
            z + dz * (r + 0.05),
            0.32,
            0.62,
            0.08,
            0,
            a,
          );
        });
        if (j > 0) disk(trim, x, wy + 0.67, z, r * 1.04, 0.11);
      }
      if (f === 0) {
        part("dome", roof, x, y, z, r * 1.23, r * 0.93, r * 1.23);
        circle(8, (dx, dz) =>
          part(
            "orb",
            cream,
            x + dx * r * 0.91,
            y + r * 0.6,
            z + dz * r * 0.91,
            r * 0.15,
            r * 0.14,
            r * 0.16,
          ),
        );
      } else {
        const rise = 1.24 + r * 0.49;
        part("spire", roof, x, y + rise / 2, z, r * 1.25, rise, r * 1.25);
        for (let k = 1; k < 4; k++)
          disk(
            f === 4 ? "#ff872f" : trim,
            x,
            y + rise * k * 0.23,
            z,
            r * 1.25 * (1 - k * 0.23) + 0.035,
            0.061,
          );
        if (f === 5)
          part(
            "spire",
            snow,
            x,
            y + rise * 0.74,
            z,
            r * 0.81,
            rise * 0.65,
            r * 0.81,
          );
        part(
          "gem",
          f === 1 ? "#66e7ff" : trim,
          x,
          y + rise + 0.09,
          z,
          0.17,
          f === 4 ? 0.65 : 0.34,
          0.17,
        );
      }
    }
    if (!floors) return;
    const h = 1.47 + 1.27 * (floors - 1) + (hotel ? 0.36 : 0);
    tower(0, -0.46, 1.6, h);
    if (f === 3)
      part("orbit", gold, 0, h + 1.19, -0.46, 1.62, 1.62, 1.62, -0.75);
    if (floors > 1) tower(1.52, 0.36, 0.81, h * 0.7);
    if (floors > 2) tower(-1.5, 0.53, 0.86, h * 0.81);
    if (hotel) for (const j of both) tower(j * 1.62, -1.51, 0.7, h + 0.24);
    steps(0.62, 1.59);
    gate(0, 0.57, 1.21, 1.14);
    if (hotel) sign(1.49, 2.39);
    return;
  }
  // Traditional roofs are wider at the eaves, with raised corner rafters.
  function roof(x, y, z, w, d, color, curved = false, high = 1) {
    const trim = curved ? gold : wood;
    part("hip", color, x, y + high * 0.49, z, w * 0.97, high, d * 0.99);
    if (high > 0.5)
      kit.roofTiles(
        x,
        y - 0.01,
        z,
        w * 0.97,
        d * 0.99,
        high,
        china ? (color === ink ? "#465371" : "#ba581a") : "#9d3922",
      );
    b(trim, x, y + high, z, w * 0.73, 0.14, 0.2);
    if (curved)
      for (const side of both) {
        b(
          gold,
          x + side * w * 0.37,
          y + high + 0.072,
          z,
          0.43,
          0.12,
          0.24,
          side * 0.51,
        );
        part(
          "gem",
          gold,
          x + side * w * 0.41,
          y + high + 0.24,
          z,
          0.12,
          0.26,
          0.12,
        );
      }
    for (const j of both) {
      b(trim, x, y, z + j * d * 0.61, w * 1.22, 0.11, 0.12);
      if (curved)
        for (const k of both) {
          b(
            color,
            x + k * w * 0.59,
            y + 0.1,
            z + j * d * 0.53,
            0.64,
            0.16,
            d * 0.22,
            k * 0.44,
          );
          part(
            "gem",
            gold,
            x + k * w * 0.655,
            y + 0.29,
            z + j * d * 0.56,
            0.09,
            0.23,
            0.09,
          );
        }
    }
  }
  function house(
    x,
    z,
    w,
    d,
    n,
    { wall, color, frame, curve, stilts, shutters, thatch, tiered, flat },
  ) {
    const start = stilts ? 1.28 : 0.54,
      front = z + d / 2;
    for (const s of both)
      for (const k of both)
        b(
          wood,
          x + s * w * 0.42,
          start * 0.57,
          z + k * d * 0.42,
          0.19,
          start,
          0.19,
        );
    for (let j = 0; j < n; j++) {
      const y = start + j * 1.4;
      b(wall, x, y + 0.67, z, w, 1.36, d);
      b(frame, x, y, z, w + 0.18, 0.15, d + 0.22);
      for (const s of both) {
        const wx = x + s * w * 0.316;
        b(frame, x + s * (w / 2 - 0.06), y + 0.69, front, 0.16, 1.4, 0.15);
        for (const k of both) {
          b(wood, x + (s * w) / 2, y + 0.71, z + k * d * 0.23, 0.1, 0.85, 0.56);
          b(
            "#ffcb71",
            x + s * (w / 2 + 0.06),
            y + 0.71,
            z + k * d * 0.23,
            0.045,
            0.67,
            0.33,
          );
          b(
            shutters ? "#206446" : frame,
            wx + k * w * 0.082,
            y + 0.74,
            front + 0.1,
            0.14,
            0.87,
            0.09,
          );
        }
        b(ink, wx, y + 0.73, front + 0.05, w * 0.134, 0.88, 0.12);
        b("#ffd588", wx, y + 0.74, front + 0.13, w * 0.1, 0.62, 0.06);
        b(wood, wx, y + 0.74, front + 0.17, 0.05, 0.68, 0.05);
        b(frame, wx, y + 0.74, front + 0.17, w * 0.14, 0.046, 0.05);
        if (j > 0 || !china) {
          b(wood, wx, y + 0.32, front + 0.23, 0.68, 0.17, 0.35);
          for (let i = -1; i <= 1; i++)
            part(
              "leaf",
              i === 0 ? gold : pink,
              wx + i * 0.19,
              y + 0.49,
              front + 0.32,
              0.146,
              0.15,
              0.155,
            );
        }
        if (curve || thatch || (!china && f === 1)) {
          part(
            "orb",
            "#ed3821",
            x + s * w * 0.42,
            y + 1.02,
            front + 0.29,
            0.16,
            0.24,
            0.16,
          );
          disk(gold, x + s * w * 0.42, y + 0.79, front + 0.29, 0.055, 0.17);
          disk(gold, x + s * w * 0.42, y + 1.02, front + 0.29, 0.169, 0.048);
          disk(red, x + s * w * 0.42, y + 0.63, front + 0.29, 0.048, 0.19);
        }
      }
      if (j === 0)
        gate(
          x,
          y,
          front + 0.09,
          Math.min(1, w * 0.38),
          shutters ? "#22614d" : wood,
        );
      else {
        b(wood, x, y + 0.69, front, 0.58, 1.21, 0.18);
        b(frame, x, y + 0.035, front + 0.21, w + 0.05, 0.15, 0.58);
        b(frame, x, y + 0.47, front + 0.47, w + 0.08, 0.1, 0.1);
        for (let k = -4; k <= 4; k++)
          b(frame, x + k * w * 0.12, y + 0.26, front + 0.47, 0.06, 0.45, 0.08);
      }
      if (tiered && j < n - 1) roof(x, y + 1.27, z, w, d, color, curve, 0.39);
    }
    const top = start + n * 1.4;
    if (flat) {
      b(red, x, top, z, w + 0.19, 0.42, d + 0.22);
      b(gold, x, top + 0.21, z, w + 0.35, 0.09, d + 0.34);
      b(cream, x, top + 0.42, z, w * 0.52, 0.43, d * 0.54);
      b(wood, x, top + 0.7, z, w * 0.6, 0.18, d * 0.63);
      for (let i = -3; i <= 3; i++)
        b(
          [red, gold, "#0e88bd", "#40ac43"][(i + 3) & 3],
          x + i * 0.42,
          top + 0.34,
          front + 0.15,
          0.36,
          0.34,
          0.07,
        );
    } else if (thatch || (!china && !resort && f === 4)) {
      const h = thatch ? 2.08 : 1.38;
      const angle = Math.atan2(h, w / 2);
      for (let j = 0; j < 9; j++)
        b(wall, x, top + (h * j) / 9, z, w * (1 - j / 9), h / 9 + 0.03, d);
      for (const j of both) {
        b(
          color,
          x + (w * j) / 4,
          top + h / 2,
          z,
          Math.hypot(w / 2, h) + 0.56,
          0.24,
          d + 0.55,
          -j * angle,
        );
        b(
          thatch ? wood : cream,
          x + (w * j) / 4,
          top + h / 2,
          front + 0.3,
          Math.hypot(w / 2, h) + 0.65,
          0.16,
          0.16,
          -j * angle,
        );
      }
      disk(wood, x, top + h * 0.38, front + 0.18, 0.23, 0.49);
      if (!thatch)
        b(wood, x + w * 0.31, top + 0.86, z - 0.36, 0.46, 1.94, 0.52);
    } else roof(x, top, z, w, d, color, curve);
    if (stilts) steps(start, front + 0.16, wood);
  }
  if (resort) {
    b("#d4c496", 0, 0.45, -1.28, 5.81, 0.19, 3.09);
    if (!china) {
      b(cream, 0, 0.46, 1.25, 4.87, 0.14, 1.88);
      b(pool, 0, 0.53, 1.25, 4.55, 0.09, 1.65);
      b("#4fd3de", 0, 0.43, 2.68, 5.94, 0.06, 0.55);
    }
    for (const j of both) {
      tree(
        j * 2.26,
        0.29,
        j === 1 && china ? "cherry" : china ? "willow" : "palm",
      );
      bush(j * 2.26, 2.25);
      part("leaf", "#73ae38", j * 1.68, 0.58, 1.42, 0.39, 0.07, 0.34);
      part("gem", pink, j * 1.68, 0.69, 1.42, 0.21, 0.21, 0.19);
    }
    const style = {
      wall: china ? "#db7241" : "#f6b547",
      color: china
        ? stone === 3
          ? "#e59821"
          : ink
        : stone
          ? "#cd4525"
          : "#dd9748",
      frame: china ? red : wood,
      curve: china || stone === 3,
      tiered: china || stone === 3,
    };
    house(
      stone === 1 ? 0.75 : 0,
      -1.28,
      stone === 1 ? 2.53 : 3.69,
      2.28,
      stone === 1 ? 1 : floors,
      style,
    );
    if (stone > 0) house(-1.82, 0.4, 1.5, 1.7, 1, style);
    if (stone === 3) house(1.82, 0.4, 1.5, 1.7, 1, style);
    if ((china && stone >= 1) || stone === 3) {
      for (let i = -4; i <= 4; i++) {
        const y = 1.04 - 0.032 * i * i;
        b(cream, i * 0.42, y, 1.83, 0.45, 0.21, 0.84);
        for (const j of both) {
          b(cream, i * 0.42, y + 0.26, 1.83 + j * 0.38, 0.11, 0.6, 0.1);
          b(cream, i * 0.42, y + 0.52, 1.83 + j * 0.38, 0.47, 0.1, 0.1);
        }
      }
    } else steps(0.64, 0.09, wood);
    return;
  }
  const plant = china
    ? ["willow", "gold", "cherry", "gold", "palm", "pine"][f]
    : ["tree", "cherry", "tree", "palm", "pine", "palm"][f];
  tree(2.02, -1.97, plant);
  if (!floors || f === 3) tree(-2, -1.67, plant);
  if (china && f === 0) b(pool, 0, 0.43, 2, 4.09, 0.04, 1.67);
  for (const s of both) bush(s * 2.16, 2, f === 3 ? gold : pink);
  if (!floors) {
    if (china && f === 3)
      for (const s of both)
        part("leaf", "#cd893e", s * 0.76, 0.57, -0.69, 1.5, 1.01, 1.3);
    for (let i = 0; i < 6; i++)
      b(cream, 0.19 * Math.sin(i), 0.46, 2.61 - 0.49 * i, 0.82, 0.09, 0.38);
    return;
  }
  if (china && f === 4) {
    // Fujian tulou with a hollow circular courtyard.
    const h = floors * 1.29 + (hotel ? 0.55 : 0);
    circle(20, (dx, dz, a, i) => {
      const section = (color, r, y, w, height, d) =>
        b(color, r * dx, y, r * dz, w, height, d, 0, a);
      section("#cf904b", 1.86, 0.43 + h / 2, 0.78, h, 0.87);
      section(ink, 1.86, 0.46 + h, 0.94, 0.31, 1.38);
      section("#595866", 1.86, 0.68 + h, 0.82, 0.22, 0.92);
      section(cream, 2.31, 0.26 + h, 0.79, 0.14, 0.11);
      for (let j = 0; j < floors; j++)
        if (i || j > 0) section(wood, 2.3, 1.14 + 1.29 * j, 0.26, 0.49, 0.11);
    });
    gate(0, 0.45, 2.32, 1.13);
    if (hotel) sign(2.42, 2.17);
    return;
  }
  if (china && f === 3) {
    for (let j = 0; j < floors; j++) {
      const y = 0.45 + j * 1.27,
        z = -0.4 - j * 0.44;
      b("#dfa665", 0, y + 0.64, z, 4.71, 1.27, 3.36);
      b("#b87c43", 0, y + 1.26, z, 4.81, 0.16, 3.62);
      for (let k = -1; k <= 1; k++) gate(k * 1.42, y, z + 1.71, 0.89);
    }
    if (hotel) {
      roof(0, 4.42, -1.18, 4.3, 2.66, ink, true);
      sign(1.61, 1.41);
    }
    return;
  }
  const style = china
    ? {
        wall: [cream, "#b93522", red, null, null, snow][f],
        frame: f === 2 ? gold : wood,
        color: f === 2 ? "#f29821" : ink,
        curve: f !== 5,
        tiered: f === 1 || f === 2,
        flat: f === 5,
      }
    : {
        wall: ["#ffc649", "#e79126", "#a6532a", "#b06834", cream, "#a64e28"][f],
        color: f === 5 ? "#da994d" : "#c84d2a",
        frame: f === 0 ? cream : wood,
        curve: f === 2,
        tiered: f === 2,
        stilts: f === 3 || f === 5,
        shutters: f === 0 || f === 4,
        thatch: f === 5,
      };
  house(0, -0.36, hotel ? 4.46 : 3.81, 3.07, floors, style);
  if (!style.stilts) steps(0.61, 1.57);
  if (hotel) {
    for (const j of both) b(wood, j * 0.83, 1.19, 1.82, 0.15, 1.57, 0.18);
    roof(0, 2, 1.65, 1.89, 1.17, style.color, style.curve, 0.52);
    sign(2.13, 1.88);
  }
}

// Earth, Wind, Fire, Water, Metal, Dark, Light, Lightning
function shrine(part, id, disk, b) {
  const color = [
    "#82dc23",
    "#8dcfff",
    "#ff5b0e",
    "#19c8ff",
    "#ffb728",
    "#a247f8",
    "#ffd443",
    "#92f4ff",
  ][id];
  const stone = [
    "#a89168",
    snow,
    "#4b2233",
    "#429cce",
    "#596073",
    "#492562",
    cream,
    "#372778",
  ][id];
  const trim = id === 5 ? "#d09aff" : gold;
  const orb = (x, y, z, r, col) => part("orb", col, x, y, z, r, r, r);
  for (const [y, r, h, col] of [
    [0.53, 2.91, 0.25, stone],
    [0.71, 2.81, 0.14, trim],
    [0.84, 2.69, 0.18, stone],
    [0.96, 2.47, 0.07, color],
    [1.1, 1.59, 0.31, cream],
    [1.34, 1.33, 0.19, trim],
    [1.5, 1.17, 0.15, stone],
    [1.6, 0.93, 0.11, color],
  ])
    disk(col, 0, y, 0, r, h);
  for (let i = 0; i < 4; i++)
    b(cream, 0, 1.39 - i * 0.24, 1.44 + i * 0.38, 1.23, 0.26, 0.42);
  for (const s of both) {
    const x = s * 2.24;
    disk(stone, x, 2.01, 0.07, 0.27, 2.29);
    for (const y of [1.13, 2.86, 3.16]) disk(trim, x, y, 0.07, 0.36, 0.16);
    part("gem", color, x, 3.62, 0.07, 0.29, 0.53, 0.29);
    for (let j = 0; j < 3; j++)
      part(
        "gem",
        id === 0 ? leaf : color,
        s * (2.36 - 0.38 * j),
        1.33,
        1.28 + 0.32 * j,
        0.28,
        0.67 - j * 0.12,
        0.28,
        -s * 0.25,
      );
  }
  if (id !== 4) {
    part("arc", id === 0 ? wood : stone, 0, 3, -0.26, 2.29, 2.55, 2.16);
    part("arc", trim, 0, 3, -0.01, 2.1, 2.31, 1.4);
    part("gem", trim, 0, 5.63, -0.16, 0.41, 0.72, 0.36);
  }
  switch (id) {
    case 0:
      for (let i = -3; i <= 3; i++)
        part(
          "leaf",
          i % 2 ? leaf : "#96c835",
          i * 0.71,
          5.62 - i * i * 0.12,
          -0.29,
          0.99,
          0.83,
          0.84,
        );
      part("gem", color, 0, 3.34, 0, 0.85, 1.39, 0.74);
      break;
    case 1:
      for (let i = 0; i < 5; i++)
        part(
          "orbit",
          i % 2 ? snow : "#6c91ef",
          0,
          2.4 + i * 0.42,
          0,
          0.43 + i * 0.21,
          1.14,
          1,
          0.43,
        );
      for (const s of both)
        for (let i = 0; i < 4; i++)
          part(
            "gem",
            i % 2 ? snow : "#cedaff",
            s * (1.61 + i * 0.31),
            4.14 + 0.23 * i,
            -0.12,
            0.32,
            1.08,
            0.26,
            -s * 0.58,
          );
      break;
    case 2:
      for (let i = -2; i <= 2; i++)
        part(
          "gem",
          i === 0 ? gold : color,
          i * 0.47,
          3.03 - 0.15 * Math.abs(i),
          0,
          0.52,
          1.71 - 0.32 * Math.abs(i),
          0.5,
          -0.23 * i,
        );
      break;
    case 3:
      orb(0, 3.49, 0, 0.93, color);
      part("orbit", snow, 0, 3.49, 0, 1.19, 1.37, 1.17, 0.5);
      circle(8, (x, z, a) =>
        part(
          "gem",
          pink,
          x * 0.56,
          1.99,
          z * 0.56,
          0.26,
          0.66,
          0.26,
          -0.53,
          Math.PI / 2 - a,
        ),
      );
      break;
    case 4:
      orb(0, 3.37, 0, 0.78, "#6d7794");
      part("ring", gold, 0, 3.37, 0, 2.21, 2.21, 2.21);
      for (const j of [-1, 0, 1])
        part("orbit", j ? trim : cream, 0, 3.37, 0, 1.87, 1.87, 1.87, j * 0.92);
      orb(1.48, 4.97, 0, 0.27, cream);
      break;
    case 5:
      orb(0, 3.06, 0, 1.06, "#6931b8");
      part("orbit", "#e79cff", 0, 3, 0, 1.61, 1.61, 1.61, 0.47);
      part("arc", color, 0, 5.65, 0.21, 0.83, 1.08, 1.59, 3.66);
      for (const j of both)
        part("gem", color, j * 1.27, 4.32, 0, 0.16, 0.57, 0.16);
      break;
    case 7:
      for (const [x, y] of [
        [0.27, 4.1],
        [-0.27, 2.67],
      ])
        part("gem", color, x, y, 0, 0.45, 1.21, 0.4, -0.52);
      b(gold, 0, 3.37, 0, 1.51, 0.29, 0.56);
      break;
    case 6:
      orb(0, 3.4, 0, 0.91, color);
      part("ring", gold, 0, 3.4, 0, 1.17, 1.17, 1.17);
      circle(16, (dx, dy, a, i) =>
        part(
          "gem",
          gold,
          dx * 1.54,
          3.4 + dy * 1.54,
          0,
          0.15,
          i % 2 ? 0.36 : 0.69,
          0.14,
          -a,
        ),
      );
  }
}
