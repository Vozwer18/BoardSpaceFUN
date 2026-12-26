import { pawn } from "./mascots.js";
import { polygonTile, landscape } from "./scenery.js";
import * as T from "./assets/three.module.min.js";
import { Kit } from "./architecture.js";
const canvas = document.createElement("canvas");
if (
  canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const backing = document.createElement("canvas");
  backing.width = 1800;
  backing.height = 1152;
  const resolution = Math.max(
    800,
    Math.min(1450, innerWidth * devicePixelRatio),
  );
  function resetSize() {
    renderer.setSize(resolution, resolution * 0.64, false);
  }
  resetSize();
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-50, 50, 32, -32, 0.1, 300);
  function alignCamera() {
    const z = cameraCenter();
    camera.position.set(
      0,
      130 * pitch(),
      z + 130 * Math.sqrt(1 - pitch() ** 2),
    );
    camera.lookAt(0, 0, z);
  }
  const light = new T.DirectionalLight(0xfff1da, 2.45);
  light.position.set(-4, 7, 6);
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xeac6aa, 1.9));
  const pieces = new T.Group();
  scene.add(pieces);
  let frame,
    signature,
    pawns = [],
    lastFrame;
  function dispose(group) {
    if (!group) return;
    group.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.isMesh && !obj.isInstancedMesh) obj.geometry.dispose();
      obj.material?.dispose();
    });
    group.removeFromParent();
  }
  function base(g) {
    const group = new T.Group();
    const corners = g.corners.map(boardLot);
    const steps = boardShapes[count].cells - 1;
    const radius = Math.hypot(corners[0].x, corners[0].z);
    const halfAngle = Math.PI / count;
    function layer(extra, y, height, color) {
      const outline = corners.map(
        (p) =>
          new T.Vector2(
            p.x * (1 + extra / radius),
            -p.z * (1 + extra / radius),
          ),
      );
      const geo = new T.ExtrudeGeometry(new T.Shape(outline), {
        depth: height,
        bevelSegments: 2,
        bevelThickness: 0.12,
        bevelSize: 0.16,
      });
      const obj = new T.Mesh(geo, new T.MeshLambertMaterial({ color }));
      obj.rotation.x = -Math.PI / 2;
      obj.position.y = y;
      group.add(obj);
    }
    const width = plotWidth();
    const rim = width / (2 * Math.cos(halfAngle)) + 0.5;
    if (count > 4) {
      layer(rim - 0.24, -3.52, 0.53, "#49324a");
      layer(rim + 0.01, -3.04, 0.2, "#f4a947");
      layer(rim, -2.89, 1.86, "#593446");
    } else layer(rim, -3.12, 2.1, "#604231");
    layer(rim + 0.06, -1.44, 0.33, "#efbc66");
    layer(rim, -1.1, 0.53, "#936139");
    layer(
      rim - 0.34,
      -0.65,
      0.34,
      ["#87bd60", "#7eb779", "#787fb4", "#a6b872"][map],
    );
    const kit = new Kit();
    const buildings = new Kit();
    const blackouts = new Kit();
    // Alternating strips on the felt and a thin gold line around the inner lawn.
    const felt = [
      ["#90c765", "#96cc6c"],
      ["#75b681", "#7ebf88"],
      ["#807cc0", "#8884c8"],
      ["#abc476", "#b5cd80"],
    ][map];
    const crossing = g.tiles.filter((c) => c.path === 1).map(boardLot);
    const spacing = crossing.length ? crossing[0].x - crossing[1].x : 0;
    const dimensions = { width, radius, halfAngle, spacing };
    if (count >= 5) landscape(kit, map, count, width, crossing, spacing);
    for (let i = -6; i <= 6; i++) {
      if (count === 4)
        kit.add(
          "block",
          felt[Math.abs(i % 2)],
          i * 2.44,
          -0.183,
          i * 2.44,
          3.46,
          0.04,
          49,
          0,
          -Math.PI / 4,
        );
    }
    for (let k = 0; k < count; k++) {
      const a = corners[k],
        b = corners[(k + 1) % count],
        angle = Math.atan2(a.z - b.z, b.x - a.x);
      const f = 1 - (width * 0.63) / (radius * Math.cos(Math.PI / count));
      kit.add(
        "block",
        "#f7d882",
        ((a.x + b.x) / 2) * f,
        -0.12,
        ((a.z + b.z) / 2) * f,
        width * steps * f,
        0.1,
        0.24,
        0,
        angle,
      );
    }
    for (const c of g.tiles) {
      const { x, z, angle } = boardLot(c);
      const dark = c.off > g.round;
      const special = {
        chance: "#fbc968",
        start: "#a9ded6",
        gift: "#f4d590",
        tax: "#ffd1be",
        travel: "#a7deed",
        jail: ["#70dded", "#ecb685", "#9675bc", "#efcda2"][map],
        event: "#ffdf86",
        resort: "#b9ebd6",
      };
      const top = dark
        ? "#111321"
        : c.owner
          ? colors[c.owner.i]
          : special[c.type] ||
            new T.Color("#fff3d9").lerp(
              new T.Color(groupColors[c.group]),
              count > 4 ? 0.13 : 0.18,
            );
      if (count >= 5) polygonTile(group, c, { x, z, angle }, dimensions, top);
      else {
        kit.add(
          "block",
          c.owner ? colors[c.owner.i] : "#9c774d",
          x,
          0.04,
          z,
          width * 0.995,
          0.64,
          width * 0.99,
          0,
          -angle,
        );
        kit.add(
          "block",
          top,
          x,
          0.41,
          z,
          width * 0.959,
          0.22,
          width * 0.95,
          0,
          -angle,
        );
      }
      if (count > 4 && c.type === "city" && !c.owner) {
        const inset = width * 0.421;
        kit.add(
          "block",
          groupColors[c.group],
          x + inset * Math.sin(angle),
          0.535,
          z - inset * Math.cos(angle),
          (c.path ? spacing : width) * 0.76,
          0.07,
          0.32,
          0,
          -angle,
        );
      }
      const view = projectLot(c);
      if (c.festival)
        buildings.bunting(
          view.x,
          view.z + width * (c.owner ? 0.18 : -0.27),
          width,
          c.owner ? c.level : null,
          -Math.sin(view.angle * 2) * 0.26,
        );
      if (c.owner) {
        const s = width * (count === 6 ? 0.092 : 0.103);
        const model = dark ? blackouts : buildings;
        model.plot(g.modelLot(c), view.x, view.z - width * 0.125, s, -0.55);
        model.matrix.identity();
      }
    }
    const lots = kit.build();
    lots.position.y = 0.52;
    group.add(lots);
    group.rotation.y = -viewRotation();
    const surface = new T.Group();
    const houses = buildings.build(),
      unlit = blackouts.build();
    unlit.children.forEach((mesh) => mesh.material.color.set("#242439"));
    houses.position.y = unlit.position.y = 0.52;
    surface.add(group, houses, unlit);
    return surface;
  }
  function clear() {
    cancelAnimationFrame(frame);
    signature = null;
    lastFrame = null;
    backing.remove();
    pawns.forEach(dispose);
    pieces.clear();
    pawns = [];
    canvas.remove();
  }
  function draw(g, portal) {
    cancelAnimationFrame(frame);
    const motion = g.motion,
      u = motion
        ? Math.min(1, (performance.now() - motion.start) / motion.duration)
        : 0;
    for (const p of g.alive) {
      const obj = pawns[p.i];
      if (!obj) continue;
      const { x, z, scale } = g.position(p, portal),
        moving = motion?.p === p;
      const from = moving ? projectLot(motion.from) : null;
      const dx = moving ? (1 - u) * (from.x - x) : 0;
      const dz = moving ? (1 - u) * (from.z - z) : 0;
      obj.position.set(x + dx, 1.2 + (moving ? 17 * u * (1 - u) : 0), z + dz);
      obj.scale.setScalar(scale);
      obj.rotation.z = moving ? 0.19 * Math.sin(2 * Math.PI * u) : 0;
      obj.rotation.y = moving ? -0.46 * Math.sign(dx) : -0.14;
    }
    renderer.render(scene, camera);
    if (motion && u < 1) frame = requestAnimationFrame(() => draw(g));
  }
  // Render the same models at inspection scale without disturbing the board camera.
  function preview(c, level) {
    const view = new T.Scene(),
      cam = new T.OrthographicCamera(-6, 6, 5.6, -5.6, 0.1, 100);
    cam.position.set(11, 12, 20);
    cam.lookAt(0, level || c.type === "resort" ? 3.1 : 1.8, 0);
    view.add(light.clone(), scene.children[1].clone());
    let model;
    if (c.type === "pawn") {
      model = pawn(c.player, -0.14);
      cam.position.set(3, 8, 22);
      cam.lookAt(0, 4, 0);
    } else {
      const kit = new Kit();
      kit.plot(
        { ...c, owner: level ? { i: c.owner?.i ?? 0 } : null, level },
        0,
        0,
        1,
        0,
      );
      model = kit.build();
    }
    view.add(model);
    const out = document.createElement("canvas");
    out.width = 420;
    out.height = 392;
    renderer.setSize(out.width, out.height, false);
    renderer.render(view, cam);
    out.getContext("2d").drawImage(canvas, 0, 0);
    resetSize();
    dispose(model);
    if (match && !match.done) draw(match);
    return out;
  }
  window.models = {
    clear,
    draw,
    preview,
    build(g) {
      const next =
        count +
        ":" +
        map +
        ":" +
        g.tiles
          .map(
            (c) =>
              (c.owner ? c.owner.i + "-" + c.level : "") +
              (c.off > g.round ? "D" : "") +
              (c.festival ? "F" : ""),
          )
          .join(",");
      if (next !== signature) {
        // Bake the static geometry only when a plot changes. Animate the pawns separately.
        alignCamera();
        const surface = base(g);
        pieces.visible = false;
        scene.add(surface);
        renderer.setSize(backing.width, backing.height, false);
        renderer.render(scene, camera);
        const context = backing.getContext("2d");
        context.clearRect(0, 0, backing.width, backing.height);
        context.drawImage(canvas, 0, 0);
        resetSize();
        dispose(surface);
        pieces.visible = true;
        signature = next;
        lastFrame = null;
      }
      $(".stage").prepend(backing, canvas);
      if (!pawns.length)
        for (const p of g.players) {
          const obj = pawn(p);
          pawns[p.i] = obj;
          pieces.add(obj);
        }
      const state = g.players.map((p) => (p.out ? "x" : p.pos)).join(",");
      for (const p of g.players) pawns[p.i].visible = !p.out;
      if (lastFrame !== state || g.motion) draw(g);
      lastFrame = state;
    },
  };
  if (match && !match.done) match.paint();
  else if (screenView === create) create();
}
