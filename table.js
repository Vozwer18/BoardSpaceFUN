function financePanel({ form, p }) {
  const row = (label, value) =>
    '<div class="amountRow"><span>' +
    label +
    "</span><b>" +
    value +
    "</b></div>";
  const balance = row(t("Cash", "Tiền mặt"), money(p.cash));
  if (form.type === "bid") {
    const { bid, high, value, lot } = form;
    return (
      '<section class="finance bidPanel">' +
      row(p.name(), money(p.cash)) +
      row(
        (lot.owner ? lot.owner.name() : t("Bank", "Ngân hàng")) +
          " · " +
          lotType(lot),
        money(value),
      ) +
      row(
        high
          ? t("Leading · ", "Dẫn đầu · ") + high.name()
          : t("Opening bid", "Giá khởi điểm"),
        money(bid),
      ) +
      '<label for="bidInput">' +
      t("Your bid (USD)", "Giá bạn trả (USD)") +
      "</label>" +
      '<input id="bidInput" type="number" inputmode="numeric" required min="' +
      (bid + 1) +
      '" max="' +
      p.cash +
      '" step="1" placeholder="' +
      (bid + 1) +
      " – " +
      p.cash +
      '" value="' +
      clean(form.input) +
      '" oninput="match.question.form.input=this.value;updateFinance()" onkeydown="if(event.key===\'Enter\')document.querySelector(\'.manualBid\').click()">' +
      '<output id="bidHelp" aria-live="polite"></output></section>'
    );
  }
  const { lots, selected, due } = form;
  if (form.type === "element") {
    return `<section class="finance salePanel">
      <div class="saleList">${lots
        .map(
          (
            c,
          ) => `<label><input type="checkbox" ${selected.has(c) ? "checked" : ""}
       onchange="selectLot(${c.i},this.checked)"><span>${c.name()}<small>${c.owner.name()}</small></span>
       <b>${factorLabel(match.rentFactor(c))}</b></label>`,
        )
        .join("")}</div>
      <output id="siteCount" aria-live="polite"></output></section>`;
  }
  return (
    '<section class="finance salePanel">' +
    balance +
    (due === null ? "" : row(t("Payment due", "Cần trả"), money(due))) +
    '<div class="saleList">' +
    lots
      .map(
        (c) =>
          '<label><input type="checkbox" ' +
          (selected.has(c) ? "checked" : "") +
          ' onchange="selectLot(' +
          c.i +
          ',this.checked)"><span>' +
          c.name() +
          "<small>" +
          lotType(c) +
          "</small></span><b>" +
          money(assetValue(c)) +
          "</b></label>",
      )
      .join("") +
    '</div><output id="proceeds" aria-live="polite"></output>' +
    (count >= 5
      ? "<small>" +
        t(
          "Each lot is auctioned separately. Unsold lots stay yours.",
          "Đấu giá riêng từng ô. Ô không có người mua vẫn thuộc về bạn.",
        ) +
        "</small>"
      : "") +
    "</section>"
  );
}
function selectLot(index, checked) {
  const { selected } = match.question.form;
  const c = match.tiles[index];
  if (checked) selected.add(c);
  else selected.delete(c);
  updateFinance();
}
function updateFinance() {
  const { form, p, choices } = match.question;
  if (form.type === "element") {
    const n = form.selected.size;
    $("#siteCount").textContent =
      t("Selected ", "Đã chọn ") + n + "/" + form.limit;
    $(".action .choices button").disabled = n !== form.limit;
    document
      .querySelectorAll(".saleList input")
      .forEach((el) => (el.disabled = n >= form.limit && !el.checked));
    return;
  }
  if (form.type === "sale") {
    const total = Array.from(form.selected).reduce(
      (s, c) => s + assetValue(c),
      0,
    );
    const remaining = p.cash + total - form.due;
    const output = $("#proceeds");
    output.dataset.short = String(form.due !== null && remaining < 0);
    output.innerHTML =
      "<span>" +
      t("Bank pays", "Ngân hàng trả") +
      "</span><strong>" +
      money(total) +
      "</strong>" +
      (form.due === null
        ? ""
        : "<span>" +
          (remaining < 0
            ? t("Still short", "Còn thiếu")
            : remaining > 0
              ? t("Surplus", "Còn thừa")
              : t("Exact payment", "Vừa đủ")) +
          "</span><strong>" +
          money(Math.abs(remaining)) +
          "</strong>");
    document
      .querySelectorAll(".action .choices button")
      .forEach(
        (b, i) =>
          (b.disabled = choices[i][1] !== "cancel" && !form.selected.size),
      );
  } else {
    const valid = $("#bidInput").validity.valid;
    $(".manualBid").disabled = !valid;
    $("#bidHelp").textContent = valid
      ? t("Bid · ", "Trả giá · ") + money(Number(form.input))
      : t("Enter a whole USD amount from ", "Nhập số USD nguyên từ ") +
        (form.bid + 1) +
        t(" to ", " đến ") +
        p.cash;
  }
}

function loanInfo(n) {
  return (
    money(n) + t(" · Repay ", " · Trả ") + money(repayment(match.active, n))
  );
}
// Inline paths keep the symbol visible on redraw, including on occupied tiles.
const chanceIcon = `<svg class="tileIcon chanceIcon" aria-hidden="true" focusable="false" width="96" height="96" viewBox="0 0 96 96">
  <g stroke-linejoin="round">
    <g transform="rotate(-17 39 52)">
      <rect x="15" y="18" width="50" height="66" rx="8" fill="#e45636" stroke="#562347" stroke-width="4"/>
      <rect x="20" y="23" width="40" height="56" rx="5" fill="#ff9743" stroke="#ffe38c" stroke-width="3"/>
    </g>
    <g transform="rotate(10 54 47)">
      <rect x="26" y="9" width="55" height="76" rx="10" fill="#51205e" stroke="#fff8d1" stroke-width="3"/>
      <rect x="28" y="8" width="51" height="72" rx="8" fill="#ffb729" stroke="#5d2364" stroke-width="3"/>
      <rect x="32" y="12" width="43" height="63" rx="5" fill="#5422ac" stroke="#fff2a9" stroke-width="2"/>
      <path fill="#8948e4" d="M33 60V18q0-5 5-5h31q5 0 5 5v9Z"/>
      <path fill="#cfa6ff" d="M34 32V18q0-4 4-4h23Z"/>
      <path d="M43 34C43 20 65 20 65 33C65 43 53 41 53 51" stroke="#361078" stroke-width="12" stroke-linecap="round" fill="none"/>
      <path d="M43 33C43 19 65 19 65 32C65 42 53 40 53 50" stroke="#fffde3" stroke-width="9" stroke-linecap="round" fill="none"/>
      <circle cx="53" cy="63" r="6" fill="#fff3a2"/>
    </g>
    <path fill="#fffad0" stroke="#f78d13" stroke-width="3" d="M17 8L21 21 31 25 21 29 17 42 13 29 3 25 13 21Z M83 53L86 62 94 65 86 68 83 77 80 68 72 65 80 62Z"/>
  </g>
</svg>`;
const signs = {
  start: "🚩",
  chance: chanceIcon,
  gift: "🎁",
  tax: "💰",
  travel: "✈️",
  get jail() {
    return (
      '<img class="tileIcon" src="assets/' +
      ["island", "gaol", "haunted", "gaol"][map] +
      '.svg" alt="">'
    );
  },
  get event() {
    return ["🏆", "🇻🇳", "🧙", "📜"][map];
  },
};
function cube(n) {
  // Rotate one standard die. The upward normal is -Y, the near face is +Z.
  const [front, right] = [
    [2, 3],
    [6, 3],
    [2, 6],
    [2, 1],
    [1, 3],
    [5, 3],
  ][n - 1];
  const faces = [front, right, n, 7 - n, 7 - right, 7 - front];
  const sides = [
    "rotateY(0deg)",
    "rotateY(90deg)",
    "rotateX(90deg)",
    "rotateX(-90deg)",
    "rotateY(-90deg)",
    "rotateY(180deg)",
  ];
  return (
    '<div class="cube">' +
    sides
      .map((side, i) => {
        const value = faces[i];
        return (
          '<div data-face="' +
          (i === 2 ? "top" : i === 3 ? "bottom" : "side") +
          '" style="transform:' +
          side +
          ' translateZ(.5em)">' +
          [...diePatterns[value - 1]]
            .map(
              (k) =>
                '<u style="grid-area:' +
                (1 + Math.floor(k / 3)) +
                "/" +
                ((k % 3) + 1) +
                '"></u>',
            )
            .join("") +
          "</div>"
        );
      })
      .join("") +
    "</div>"
  );
}
function shortCash(n) {
  return map === 1 ? "₫" + Number((n / 40).toFixed(3)) + "M" : money(n);
}

// The DOM controls and WebGL meshes use the same orthographic projection.
const pitch = () => [0, 0, 0, 0, 0.56, 0.61, 0.57][count];
const cameraCenter = () => (count === 5 ? 4.6 : count === 6 ? -1 : 0);
// Terrain and crossings are built in board coordinates. Rotate the whole
// surface once, then place labels, buildings, pawns and effects in view space.
const viewRotation = () => (count === 6 ? Math.PI / 2 : Math.PI);
const projectDepth = (z) => (z - cameraCenter()) * pitch();
function plotWidth() {
  const { radius, scale, cells } = boardShapes[count];
  return (2 * radius * scale * Math.sin(Math.PI / count)) / (cells - 1);
}
function boardLot(c) {
  const rot = count === 4 ? Math.PI / 4 : 0;
  const dx = c.x - 50,
    dz = c.y - (count === 5 ? 54 : 50);
  const { scale: k, angle: offset } = boardShapes[count];
  let angle =
    rot +
    Math.PI / count +
    Math.PI / 2 +
    offset +
    (c.family * Math.PI * 2) / count;
  if (c.path) angle = 0;
  return {
    x: k * (dx * Math.cos(rot) - dz * Math.sin(rot)),
    z: k * (dx * Math.sin(rot) + dz * Math.cos(rot)),
    angle,
  };
}
function projectLot(c) {
  const { x, z, angle } = boardLot(c);
  return count === 6
    ? { x: -z, z: x, angle: angle + viewRotation() }
    : { x: -x, z: -z, angle: angle + viewRotation() };
}
const toScreen = (x, z) =>
  "left:" +
  (50 + x) +
  "%;top:" +
  ((32 + projectDepth(z) - 0.85) * 100) / 64 +
  "%;";
function badge(c) {
  return c.type === "city"
    ? '<b class="groupBadge" style="--group:' +
        groupColors[c.group] +
        '">' +
        (c.group + 1) +
        "</b>"
    : "";
}
function factorLabel(n) {
  return "×" + String(n).replace(".", vi ? "," : ".");
}
function rentDetails(c) {
  const g = match;
  const parts = [
    [t("Base rent", "Tiền thuê gốc"), money(g.baseRent(c))],
    ...(c.owner
      ? [[t("Buyout ×1.8", "Mua lại ×1,8"), money(buyoutPrice(c))]]
      : []),
    ...(c.off > g.round ? [[outageText(c, g), "⚡"]] : []),
    ...(c.festival ? [[t("Festival", "Lễ hội"), vi ? "+0,5" : "+0.5"]] : []),
    ...(g.monopolyGroup(c)
      ? [[t("Color monopoly", "Độc quyền nhóm màu"), "+1"]]
      : []),
    ...(g.event === c ? [[eventName(), "+" + g.mult]] : []),
    ...(map === 2 && c.owner?.fire.includes(c.i)
      ? [[elements[2](), vi ? "+0,5" : "+0.5"]]
      : []),
    ...(map === 2 && g.players.some((p) => p.earth.includes(c.i))
      ? [[elements[0](), vi ? "−0,5" : "−0.5"]]
      : []),
    [t("Total multiplier", "Tổng hệ số"), factorLabel(g.rentFactor(c))],
    [
      c.owner ? t("Rent", "Tiền thuê") : t("Land rent", "Thuê đất trống"),
      money(g.rent(c)),
    ],
  ];
  return (
    '<div class="breakdown">' +
    parts
      .map(([label, value]) => "<div>" + label + "<b>" + value + "</b></div>")
      .join("") +
    "</div>"
  );
}
function junctionHint(p, c) {
  const across = junctionDirection(p, c);
  const choice =
    across === undefined
      ? t("Choose on first visit", "Chọn hướng lần đầu")
      : (across ? acrossLabel : straightLabel)();
  return t("Lap ", "Vòng ") + (p.laps + 1) + " · " + choice;
}
function outageText(c, g) {
  const n = c.off - g.round;
  return t(
    "Blackout · " + n + (n === 1 ? " round left" : " rounds left"),
    "Mất điện · Còn " + n + " lượt chung",
  );
}
// Attach a single ring to the host tile. Its CSS animation ends with the venue.
const eventSparkles =
  '<svg class="goldDust" aria-hidden="true" viewBox="0 0 100 60">' +
  Array.from({ length: 18 }, (_, i) => {
    const a = (i * Math.PI) / 9;
    const x = 50 + 49 * Math.cos(a),
      y = 29 + 29 * Math.sin(a);
    return `<path transform="translate(${x} ${y}) scale(${i % 3 === 0 ? 1.1 : 0.7})" style="animation-delay:-${i * 0.71}s" d="M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z"/>`;
  }).join("") +
  "</svg>";
function cell(g, c) {
  const { x, z, angle } = projectLot(c);
  const dark = c.off > g.round;
  const fire = map === 2 && c.owner?.fire.includes(c.i);
  const earth = map === 2 && g.players.some((p) => p.earth.includes(c.i));
  const flag = c.cursedBy
    ? "☾"
    : c.trap
      ? "⚠"
      : c.fork != null
        ? "⇄"
        : (fire ? "🔥" : "") + (earth ? "🌿" : "");
  const price = c.owner
    ? shortCash(g.rent(c))
    : c.price
      ? shortCash(g.purchasePrice(g.active, c))
      : "";
  const priceLabel = c.owner ? t("Rent", "Tiền thuê") : t("Buy", "Giá mua");
  const summary = [
    c.name(),
    c.fork != null ? junctionHint(g.active, c) : "",
    price ? priceLabel + " " + price : "",
    c.festival ? t("Festival", "Lễ hội") : "",
    c.guarded ? cardNames.shield() : "",
    dark ? outageText(c, g) : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const icon =
    signs[c.type] ||
    (c.owner && !window.models
      ? c.type === "resort"
        ? map === 2
          ? ["🌿", "🌪", "🔥", "💧", "⚙", "☾", "☀", "⚡"][c.stone]
          : "🏝️"
        : c.level
          ? "🏠"
          : "🌳"
      : "");
  const occupied = g.alive.some((p) => p.pos === c.i);
  const compactIcon = occupied && c.type === "chance";
  // Route flags around the steep sides without covering the next price.
  let flags = "";
  if (c.festival && !c.path) {
    if (!window.models && count === 5 && [1, 3].includes(c.family))
      flags = x > 0 ? "flagsLeft" : "flagsRight";
    if (!window.models && count === 6 && c.family % 3 !== 1)
      flags = x > 0 ? "flagsRight" : "flagsLeft";
  }
  const classes = [
    c.type,
    c.corner ? "corner" : "",
    c.price && c.name().length >= 10 ? "longName" : "",
    c.owner ? "owned" : "",
    c.cursedBy ? "cursed" : "",
    dark ? "blackout" : "",
    c.festival ? "festival" : "",
    flags,
    occupied ? "occupied" : "",
    g.rentFactor(c) !== 1 ? "boosted" : "",
    g.active.pos === c.i ? "here" : "",
  ].join(" ");
  const tone = c.owner ? colors[c.owner.i] : "#344937";
  return (
    '<button class="cell ' +
    classes +
    '" onclick="inspectTile(' +
    c.i +
    ')" style="' +
    toScreen(x, z) +
    "--tone:" +
    tone +
    ";--angle:" +
    angle +
    'rad" title="' +
    summary +
    '">' +
    (g.event === c ? eventSparkles : "") +
    (c.festival && !window.models
      ? '<img class="bunting" alt="" src="assets/bunting.svg">'
      : "") +
    (c.guarded
      ? '<svg class="lotShield" viewBox="0 0 32 36"><path d="M16 2 30 7Q30 28 16 34Q2 28 2 7Z" fill="#1255b1" stroke="#ffed96" stroke-width="3"/><path fill="#65dcff" d="M16 5 5 9Q5 24 16 30Z"/><path d="m9 16 5 5 9-10" stroke="white" fill="none" stroke-width="4"/></svg>'
      : "") +
    (dark
      ? `<b class="outageCount" aria-label="${outageText(c, g)}">⚡ ${c.off - g.round}</b>`
      : "") +
    (flag ? '<i class="statusIcon">' + flag + "</i>" : "") +
    (compactIcon ? "<div>" + icon : "<span>" + icon + "</span><div>") +
    c.name() +
    (price
      ? '<small aria-label="' +
        priceLabel +
        " " +
        price +
        '">' +
        price +
        "</small>"
      : "") +
    "</div>" +
    badge(c) +
    (g.rentFactor(c) !== 1
      ? '<b class="factor">' + factorLabel(g.rentFactor(c)) + "</b>"
      : "") +
    "</button>"
  );
}
function regionNames() {
  return t(
    [
      ["Dutch", "French", "Alpine", "Mediterranean", "Nordic", "Tudor"],
      ["Hanoi", "Hoi An", "Hue", "Mekong", "Da Lat", "Highlands"],
      [
        "Enchanted Forest",
        "Crystal Realm",
        "Sky Kingdom",
        "Arcane City",
        "Ember Valley",
        "Frostlands",
      ],
      ["Jiangnan", "Beijing", "Tang Capital", "Shanxi", "Fujian", "Plateau"],
    ][map],
    [
      ["Hà Lan", "Pháp", "Dãy Alps", "Địa Trung Hải", "Bắc Âu", "Tudor"],
      ["Hà Nội", "Hội An", "Huế", "Mê Kông", "Đà Lạt", "Tây Nguyên"],
      [
        "Rừng thần tiên",
        "Miền pha lê",
        "Vương quốc trên mây",
        "Thành phố huyền thuật",
        "Thung lũng lửa",
        "Xứ băng giá",
      ],
      [
        "Giang Nam",
        "Bắc Kinh",
        "Kinh đô nhà Đường",
        "Sơn Tây",
        "Phúc Kiến",
        "Cao nguyên",
      ],
    ][map],
  );
}
// The gallery uses the very same meshes as the board, without claiming any lots.
function gallery(index = 0, level = 3) {
  const resort = index >= 6,
    stone = index - 6;
  const names = regionNames().concat(
    map === 2
      ? elements.map((name) => name())
      : [1, 2, 3, 4].map((i) => t("Resort level ", "Resort cấp ") + i),
  );
  const c = resort
    ? { type: "resort", stone, family: 3 }
    : { type: "city", family: index };
  const tabs = (from, to) =>
    names
      .slice(from, to)
      .map((label, j) =>
        btn(
          label,
          "gallery(" + (j + from) + "," + level + ")",
          index === from + j ? "green" : "",
        ),
      )
      .join("");
  pop(
    maps()[map],
    '<div class="gallery"><section><h3>' +
      t("Regions", "Vùng đất") +
      "</h3><div>" +
      tabs(0, 6) +
      "</div><h3>" +
      (map === 2
        ? t("Elements", "Nguyên tố")
        : t("Resorts", "Khu nghỉ dưỡng")) +
      "</h3><div>" +
      tabs(6) +
      "</div></section><section><strong>" +
      names[index] +
      '</strong><div id="model"></div><div id="levels"></div>' +
      (resort && map === 2 ? stoneText[stone]() : "") +
      "</section></div>",
  );
  showLot(index, level, c);
}
function showLot(i, level, example) {
  const c = example || match.modelLot(match.tiles[i]);
  const stages = [t("Land", "Đất"), 1, 2, 3, t("Hotel", "Khách sạn")];
  const root = $("#model");
  if (!root) return;
  root.replaceChildren(window.models.preview(c, level));
  if (c.type === "city")
    $("#levels").innerHTML = stages
      .map((s, n) =>
        btn(
          s,
          (example ? "gallery(" : "showLot(") + i + "," + n + ")",
          n === level ? "green" : "",
        ),
      )
      .join("");
}
function lotType(c) {
  if (c.type === "resort" && map === 2) return t("Element", "Nguyên tố");
  return c.type === "resort"
    ? t("Resort", "Khu nghỉ dưỡng") +
        (c.owner ? t(" · Level ", " · Cấp ") + match.beachTier(c.owner) : "")
    : levelName(c.level);
}
function curseCountdown(p) {
  const dark = match.element(p, 5);
  if (!dark) return "";
  const n = dark.nextCurseLap - p.laps;
  return (
    "<p>☾ " +
    t(
      "Dark · Next curse in " + n + (n === 1 ? " lap" : " laps"),
      "Ám · Còn " + n + " vòng đến lần nguyền tiếp theo",
    ) +
    "</p>"
  );
}
function stoneProgress(c) {
  const p = c.owner;
  if (!p || map !== 2 || c.type !== "resort") return "";
  if (c.stone === 3)
    return p.shield
      ? " · 🛡 " + t("Ready", "Đang bảo vệ")
      : " · " + t("Recharge ", "Hồi khiên ") + p.waterHits + "/2";
  if (![0, 2].includes(c.stone)) return "";
  const key = c.stone === 0 ? "earth" : "fire";
  return (
    " · " +
    p[key + "Hits"] +
    "/2 · " +
    (p[key].map((i) => match.tiles[i].name()).join(", ") ||
      t("Waiting for cities", "Chờ có thành phố"))
  );
}
function inspectTile(i) {
  const c = match.tiles[i];
  const canPreview = c.owner && window.models;
  const family = regionNames()[c.family];
  pop(
    c.name(),
    (c.type === "chance"
      ? '<div class="chanceDetail">' + chanceIcon + "</div>"
      : "") +
      (canPreview
        ? '<div id="model"></div><div class="styleName">' +
          (c.type === "city" ? family : "") +
          '</div><div id="levels"></div>'
        : "") +
      "<p>" +
      (c.owner
        ? c.owner.name() +
          " · " +
          lotType(c) +
          (c.type === "city"
            ? ""
            : "<br>" + t("Rent", "Tiền thuê") + " " + money(match.rent(c)))
        : c.price
          ? (c.type === "resort" ? lotType(c) + " · " : "") +
            t("Buy ", "Giá mua ") +
            money(match.purchasePrice(match.active, c))
          : c.type === "chance" || c.type === "event"
            ? ""
            : specials[c.type]()) +
      "</p>" +
      (c.type === "city"
        ? rentDetails(c) +
          "<p>" +
          badge(c) +
          " " +
          match.groups[c.group]
            .map((o) => o.name() + (o.owner === match.active ? " ✓" : ""))
            .join(" · ") +
          "</p>" +
          (!c.path
            ? t("Edge ", "Cạnh ") + c.edges.map((e) => e + 1).join("/") + " · "
            : t("Crossing ", "Lối ngang ") + (3 - c.path) + " · ") +
          family
        : "") +
      (c.type === "jail" ? detentionRules() : "") +
      (c.type === "travel" ? travelRules() : "") +
      (c.type === "event"
        ? (match.event
            ? "<b>" + match.event.name() + " +" + match.mult + "×</b>"
            : "") +
          "<p>" +
          eventRules() +
          "</p>"
        : "") +
      (c.type === "tax"
        ? t("10% of your fixed assets", "10% giá trị bất động sản") +
          " · " +
          money(match.taxDue(match.active))
        : "") +
      (c.type === "chance" ? chanceRules() : "") +
      (map === 2 && c.type === "resort"
        ? stoneText[c.stone]() + stoneProgress(c)
        : "") +
      (map === 2 && c.stone === 7 && c.owner
        ? " ⚡ " + (c.charge || 0) + "/6"
        : "") +
      (map === 2 && c.type === "resort" && c.stone === 5 && c.owner
        ? curseCountdown(c.owner)
        : "") +
      (c.cursedBy
        ? "<p>☾ " +
          t(
            "No rent until the next lap of ",
            "Miễn tiền thuê đến lần qua Xuất phát tiếp theo của ",
          ) +
          c.cursedBy.name() +
          "</p>"
        : "") +
      (c.fork != null
        ? "<p><b>⇄ " +
          match.active.name() +
          " · " +
          junctionHint(match.active, c) +
          "</b></p>" +
          junctionRules()
        : "") +
      (c.guarded ? " · 🛡 " + cardNames.shield() : "") +
      (c.trap ? " · " + cardNames.trap() : ""),
  );
  if (canPreview) showLot(i, c.level);
}
function chanceRules() {
  return (
    t(
      "Good and bad cards have equal odds while both are playable. Drawn tickets never return. Remaining tickets",
      "Tốt và xấu có xác suất bằng nhau khi cả hai nhóm còn thẻ dùng được. Phiếu đã rút sẽ không quay lại. Số phiếu còn lại",
    ) +
    " · " +
    Object.values(match.stock).reduce((a, b) => a + b, 0)
  );
}
function cardHand(p) {
  const cards = [
    [
      "escape",
      "🔑",
      t("Used automatically on detention", "Tự dùng khi vào ô giam"),
    ],
    ["reroll", "🎲", t("Choose after rolling", "Chọn dùng ngay sau khi tung")],
    [
      "free",
      "🎟️",
      t("Used on your next rent payment", "Tự dùng vào lần trả tiền thuê tới"),
    ],
    [
      "half",
      "½",
      t("Halves the next payable rent", "Giảm nửa tiền thuê phải trả lần tới"),
    ],
  ].filter(([k]) => p[k]);
  return (
    '<section class="cardHand"><h3>' +
    t("Unused Chance cards", "Thẻ Cơ hội chưa dùng") +
    "</h3><div>" +
    (cards.length
      ? cards
          .map(
            ([k, symbol, info]) =>
              "<details><summary><b>" +
              symbol +
              "</b>" +
              cardNames[k]() +
              " ×" +
              p[k] +
              "</summary>" +
              info +
              "</details>",
          )
          .join("")
      : t("No cards", "Chưa có thẻ")) +
    "</div></section>"
  );
}
function inspectPlayer(i) {
  const p = match.players.find((q) => q.i === i);
  pop(
    p.name() + (teamSize > 1 ? " · " + teamName(p) : ""),
    cardHand(p) +
      (window.models ? '<div id="pawnView"></div>' : "") +
      "<p>" +
      (p.detained
        ? "🔒 " + jailName() + " · " + jailProgress(p) + "<br>"
        : "") +
      (p.pendingTrip
        ? t("✈ Next turn · ", "✈ Lượt sau · ") +
          (p.pendingTrip === "paid"
            ? specials.travel()
            : cardNames[p.pendingTrip]()) +
          "<br>"
        : "") +
      t("Lap ", "Vòng cá nhân ") +
      (p.laps + 1) +
      " · " +
      t("Net worth", "Tổng tài sản") +
      " " +
      money(match.worth(p)) +
      "<br>" +
      t("Fixed assets", "Bất động sản") +
      " · " +
      money(match.fixedAssets(p)) +
      "<br>" +
      specials.tax() +
      " (10%) · " +
      money(match.taxDue(p)) +
      (match.wins.line
        ? "<br>" +
          winLabels.line() +
          " · " +
          match.completedLines(p) +
          "/" +
          winTargets().line
        : "") +
      (match.wins.triple
        ? "<br>" +
          winLabels.triple() +
          " · " +
          match.completed(p) +
          "/" +
          winTargets().triple
        : "") +
      (match.wins.resort
        ? "<br>" +
          winLabels.resort() +
          " · " +
          match.resorts(p) +
          "/" +
          winTargets().resort
        : "") +
      "</p>" +
      match
        .owned(p)
        .map((c) => (c.guarded ? "🛡 " : "") + c.name() + " · " + lotType(c))
        .join(" · ") +
      "<hr>" +
      curseCountdown(p) +
      (map === 2
        ? match
            .owned(p)
            .filter((c) => c.type === "resort" && c.stone < 4)
            .map((c) => stoneText[c.stone]() + stoneProgress(c))
            .join("<br>")
        : "") +
      (p.debt
        ? t("Repay in round ", "Trả vào lượt chung ") +
          p.debt.due +
          " · " +
          money(p.debt.amount)
        : ""),
  );
  if (window.models)
    $("#pawnView").append(window.models.preview({ type: "pawn", player: p }));
}
function historyPanel() {
  pop(
    t("Game log", "Nhật ký ván đấu"),
    '<div class="logBook">' +
      match.logs
        .map((f) => {
          const line = f().replace(
            /([+−])([$₫✦¥][0-9,]+)/g,
            (_, sign, amount) =>
              '<b class="' +
              (sign === "+" ? "earned" : "spent") +
              '">' +
              sign +
              amount +
              "</b>",
          );
          return (
            "<p><small>" +
            t("Round ", "Lượt ") +
            f.round +
            "</small><span>" +
            line +
            "</span></p>"
          );
        })
        .join("") +
      "</div>",
  );
}
function detentionRules() {
  return (
    t(
      "Roll doubles to leave and move by that roll, or pay ",
      "Tung đôi để ra và đi theo số vừa tung, hoặc trả ",
    ) +
    money(200) +
    t(
      " before rolling. After three turns in detention, leave for free and roll normally on your fourth turn. An escape card works automatically.",
      " trước khi tung. Sau 3 lượt bị giam, bạn được ra miễn phí và tung xúc xắc bình thường ở lượt thứ 4. Thẻ thoát giam được dùng tự động.",
    )
  );
}
function eventRules() {
  return t(
    "Choose a city you own. The first event adds +1× rent. Each new event adds another +1×, up to +10×, even if the host or city changes. Only the current venue gets the bonus.",
    "Chọn một thành phố bạn sở hữu. Sự kiện đầu tiên cộng 1× tiền thuê. Mỗi lần tổ chức tiếp theo tăng thêm 1×, tối đa +10×, kể cả khi đổi người tổ chức hoặc địa điểm. Chỉ thành phố đang tổ chức được hưởng mức thưởng này.",
  );
}
function travelRules() {
  return t(
    "Travel and World Tour use your next turn. Doubles let you depart immediately. Choose a vacant property or your own. World Tour takes you to the event. Travel directly from your current square. Only crossing Start earns a lap bonus.",
    "Du lịch và thẻ Du lịch thế giới dùng lượt tiếp theo. Nếu tung đôi, bạn đi ngay. Chọn ô trống hoặc ô của bạn. Thẻ Du lịch thế giới đưa bạn tới nơi tổ chức sự kiện. Đi từ ô hiện tại theo chiều tiến. Chỉ nhận thưởng vòng khi thực sự đi qua Xuất phát.",
  );
}
function junctionRules() {
  return t(
    "Each player chooses straight or across the first time they leave each ⇄ junction. On a later lap, they automatically take the other route. Backtracking keeps the current lap’s direction.",
    "Ở mỗi ngã rẽ ⇄, từng người chọn đi thẳng hoặc đi ngang lần đầu. Khi quay lại ở vòng sau, quân tự đi theo hướng còn lại. Nếu đi lùi rồi quay lại trong cùng vòng, quân vẫn đi hướng cũ.",
  );
}
function help() {
  pop(
    t("Rules", "Luật chơi"),
    '<div class="guide">' +
      [
        t(
          "Last player standing wins. On timeout, highest net worth wins. Sell assets to cover a shortfall. You go bankrupt only if you still cannot pay after selling everything.",
          "Người còn lại cuối cùng thắng. Hết giờ, người có tổng tài sản cao nhất thắng. Thiếu tiền thì bán tài sản để trả. Chỉ phá sản khi đã bán hết mà vẫn thiếu tiền.",
        ),
        t(
          "After rent, you can buy a rival city for 1.8 times the value of the land and buildings. The owner receives the payment. The building keeps its level. A shield blocks one attempt.",
          "Sau khi tính tiền thuê, bạn có thể mua lại ô thành phố của đối thủ với giá gấp 1,8 lần tổng giá trị đất và nhà. Chủ cũ nhận tiền, công trình giữ nguyên cấp. Khiên chặn một lần mua lại.",
        ),
        ...Object.keys(match.wins)
          .filter((k) => match.wins[k])
          .map((k) => "<b>" + winLabels[k]() + "</b> · " + winHints[k]()),
        t(
          "Tax is 10% of the value of owned properties and buildings, excluding cash. Tax evasion sends you to detention and costs ",
          "Thuế bằng 10% giá trị đất, công trình và các ô đã mua, không tính tiền mặt. Trốn thuế bị giam và phạt ",
        ) +
          money(60) +
          ".",
        t(
          "Doubles grant another roll. Three in a row send you directly to detention.",
          "Tung đôi được đi tiếp. Ba lần đôi liên tiếp bị đưa thẳng đến ô giam.",
        ),
        t(
          "The bank pays the full value of land and existing buildings. Select one or more lots. Fractional charges round up to whole USD.",
          "Chọn một hoặc nhiều ô để bán cho ngân hàng theo giá gốc đất và công trình hiện có. Các khoản lẻ được làm tròn lên đến USD nguyên.",
        ),
        t(
          "Doubles occur about 12.7% of the time. After 15 seconds without a roll, auto-play takes over until you tap the screen.",
          "Xác suất tung đôi khoảng 12,7%. Sau 15 giây chưa tung, máy chơi thay đến khi bạn chạm màn hình.",
        ),
        teamSize > 1
          ? t(
              "Separate wallets. No rent between teammates. Give up to $100 to one teammate per turn. Teams combine net worth at timeout.",
              "Tiền riêng, không thu tiền thuê của đồng đội. Mỗi lượt hỗ trợ một đồng đội tối đa 100 USD. Hết giờ tính tổng tài sản đội.",
            )
          : "",
        count === 6
          ? t(
              "You can sell before rolling or to finance a purchase.",
              "Bạn được chủ động bán trước khi tung hoặc khi mua nhà.",
            )
          : t(
              "You can only sell to cover required payments or when instructed by a card.",
              "Chỉ được bán khi thiếu tiền cho khoản bắt buộc hoặc khi có thẻ yêu cầu.",
            ),
        detentionRules(),
        travelRules(),
        t(
          "Unowned plots show purchase prices without construction. Owned plots show rent.",
          "Ô trống ghi giá mua chưa gồm chi phí xây nhà. Ô có chủ ghi tiền thuê.",
        ),
        "<details><summary>" +
          t("Monopoly sets", "Các bộ độc quyền") +
          "</summary>" +
          match.groups
            .map(
              (group) =>
                "<p>" +
                badge(group[0]) +
                " " +
                group.map((c) => c.name()).join(" · ") +
                "</p>",
            )
            .join("") +
          "</details>",
        eventRules(),
        t(
          "Rent bonuses add together. Festival +0.5, a complete color group +1, an event +1 to +10.",
          "Các hệ số thuê được cộng dồn. Lễ hội +0,5, đủ bộ màu +1, sự kiện +1 đến +10.",
        ),
        t("Festival cities", "Thành phố có lễ hội") +
          " · " +
          match.festivals.map((c) => c.name()).join(", "),
        t(
          "Pass Start once with your own piece to unlock level 3. Return to a level 3 house to build a hotel. Each upgrade costs half the land price.",
          "Quân của bạn phải qua Xuất phát một lần để mở cấp 3. Quay lại nhà cấp 3 để xây khách sạn. Mỗi cấp tốn nửa giá đất.",
        ),
        t(
          "Land exactly on Start to upgrade one of your level 1 or 2 houses to level 3 for free.",
          "Dừng đúng ô Xuất phát để chọn một nhà cấp 1 hoặc 2 của bạn và nâng miễn phí lên cấp 3.",
        ),
        t(
          "Rent is 20% for land and 40% per building level.",
          "Tiền thuê đất trống là 20% giá đất, nhà là 40% mỗi cấp.",
        ) +
          " " +
          (map === 2
            ? t(
                "1 USD = 5 GEM. Elements cost 1,250 GEM and earn 375 GEM each. Owning all elements does not win the match.",
                "1 USD = 5 GEM. Mỗi ô nguyên tố giá 1.250 GEM, thu 375 GEM. Sở hữu mọi nguyên tố không làm bạn thắng ngay.",
              )
            : t(
                "All resorts cost " +
                  money(beachPrice) +
                  ". Rent per resort with 1, 2, 3 or 4+ owned",
                "Mỗi khu nghỉ dưỡng có giá " +
                  money(beachPrice) +
                  ". Tiền thuê mỗi resort khi sở hữu 1, 2, 3 hoặc từ 4 resort",
              ) +
              " · " +
              [50, 100, 200, 400].map(money).join(" / ")),
        t(
          "Tap a tile or player for details.",
          "Chạm vào ô hoặc người chơi để xem chi tiết.",
        ),
        count >= 5
          ? t(
              "Auction every 3 rounds, starting with unsold cities. When selling, choose auction or bank. Bid manually in USD or raise by $20.",
              "Đấu giá mỗi 3 lượt chung, ưu tiên đất trống. Khi bán, chọn đấu giá hoặc bán cho ngân hàng. Nhập giá bằng USD hoặc tăng nhanh 20 USD.",
            )
          : "",
        count === 6 ? junctionRules() : "",
        map === 1
          ? t(
              "Two loans per match, due after 3 rounds. Limit starts at ₫3M and rises ₫500k per lap. Interest starts at 30% and rises 2 percentage points every 5 laps.",
              "Tối đa 2 khoản vay mỗi ván, trả sau 3 lượt chung. Hạn mức 3 triệu đồng, tăng 500 nghìn mỗi vòng. Lãi ban đầu 30%, tăng 2 điểm phần trăm mỗi 5 vòng.",
            )
          : map === 2
            ? match.tiles
                .filter((c) => c.type === "resort")
                .map((c) => stoneText[c.stone]())
                .join("<br>")
            : map === 3
              ? t(
                  "The poorest receives ¥70 every two rounds.",
                  "Người nghèo nhất nhận ¥70 mỗi hai lượt chung.",
                )
              : "",
        "<details><summary>" +
          specials.chance() +
          "</summary>" +
          chanceRules() +
          "<br>" +
          makeDeck()
            .map((k) => cardNames[k]() + " ×" + match.stock[k])
            .join("<br>") +
          "</details>",
      ]
        .filter(Boolean)
        .map((s) => "<p>" + s + "</p>")
        .join("") +
      "</div>",
  );
}
function confirmEnd() {
  pop(
    t("Leave match?", "Rời ván chơi?"),
    btn(t("Leave", "Rời ván"), "menu()", "green"),
  );
}
Object.assign(Match.prototype, {
  position(p, portal) {
    const pos = (q) => (portal?.player === q.i ? portal.tile : q.pos);
    const c = this.tiles[pos(p)],
      group = this.alive.filter((q) => pos(q) === c.i);
    const { x, z } = projectLot(c);
    const s = plotWidth() * 0.128;
    return {
      x:
        x +
        (count === 6 && Math.abs(x) > 42 ? -Math.sign(x) * 1.65 : 0) +
        (group.indexOf(p) - (group.length - 1) / 2) *
          Math.min(4, 13 / group.length) *
          s,
      z: z + 1.2 * s,
      scale:
        s *
        Math.min(1, 2.1 / group.length + 0.16) *
        (portal?.player === p.i ? portal.size : 1),
    };
  },
  drawTokens(portal) {
    if (window.models) return window.models.draw(this, portal);
    for (const p of this.alive) {
      const el = $("#pawn" + p.i);
      if (!el) continue;
      const { x, z } = this.position(p, portal);
      el.style.cssText = toScreen(x, z) + "border-color:" + colors[p.i];
      if (portal?.player === p.i) {
        el.style.scale = portal.size;
        el.style.transformOrigin = "50% 89%";
      }
      if (this.motion?.p === p) {
        const from = projectLot(this.motion.from),
          to = projectLot(this.motion.to),
          duration = this.motion.duration,
          w = $(".stage").clientWidth / 100;
        el.animate(
          Array.from({ length: 13 }, (_, i) => {
            const u = i / 12;
            return {
              translate:
                (from.x - to.x) * (1 - u) * w +
                "px " +
                (pitch() * (from.z - to.z) * (1 - u) - 16 * u * (1 - u)) * w +
                "px",
            };
          }),
          { duration },
        );
      }
    }
  },
  awaitDice() {
    return animateDice(this);
  },
  tick() {
    if (this.done) return;
    const seconds = Math.max(0, Math.ceil((this.end - Date.now()) / 1000));
    if (!this.remote && seconds <= 0) return this.finish();
    if (!this.remote) this.checkRollClock();
    const rollClock = $("#rollClock");
    if (rollClock && this.deadline)
      rollClock.textContent =
        "⏱ " +
        Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000)) +
        "s";
    if (this.notice && Date.now() > this.notice.until) {
      this.notice = null;
      $("#bankruptcy")?.remove();
    }
    if ($("#clock"))
      $("#clock").textContent =
        Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  },
  paint() {
    if (this.done) return this.results();
    const q = this.question,
      p = q?.p ?? this.waitFor ?? this.active;
    const polygon = this.corners
      .map((c) => {
        const { x, z } = projectLot(c);
        return 50 + x + "% " + ((32 + projectDepth(z)) * 100) / 64 + "%";
      })
      .join(",");
    const isRoll = q?.choices[0]?.[1] === "roll" && !this.element(p, 1);
    const loan = this.loanAmount
      ? '<input type="range" aria-label="' +
        t("Loan amount", "Số tiền vay") +
        '" min="1" max="' +
        loanLimit(p) +
        '" value="' +
        this.loanAmount +
        '" oninput="match.loanAmount=+this.value;this.nextElementSibling.value=loanInfo(match.loanAmount)"><output>' +
        loanInfo(this.loanAmount) +
        "</output>"
      : "";
    const buttons = q?.choices.map(([f, value], i) =>
      btn(
        isRoll && i === 0
          ? '<span class="fullRoll">' +
              f() +
              '</span><span class="shortRoll">' +
              t("Roll", "Tung") +
              '</span> <span id="rollClock"></span>'
          : f(),
        "match.answer?.(" + i + ")",
        value === "customBid" ? "green manualBid" : i === 0 ? "green" : "",
      ),
    );
    const prompt = q
      ? "<strong>" +
        q.title() +
        "</strong>" +
        loan +
        (this.aid
          ? '<input type="range" min="1" max="' +
            Math.min(100, p.cash) +
            '" aria-label="' +
            t("Gift amount", "Số tiền hỗ trợ") +
            '" value="' +
            this.aid +
            '" oninput="match.aid=+this.value;this.nextElementSibling.value=money(match.aid)"><output>' +
            money(this.aid) +
            "</output>"
          : "") +
        (q.form ? financePanel(q) : "") +
        '<div class="choices">' +
        (isRoll ? buttons[0] : buttons.join("")) +
        "</div>"
      : "<strong>" +
        p.name() +
        " · " +
        (this.card
          ? this.card()
          : this.rolling
            ? t("Rolling…", "Đang tung…")
            : t("Playing…", "Đang đi…")) +
        "</strong>";
    const total = this.dice.reduce((a, b) => a + b) + (this.wind || 0);
    const caption = this.rolling
      ? t("Rolling…", "Đang tung…")
      : !q && this.waitFor
        ? t("Waiting for ", "Chờ ") +
          p.name() +
          ' · <span id="rollClock"></span>'
        : p.name() + (isRoll || !this.hasRolled ? "" : " · " + total);
    const controls =
      '<div class="controls ' +
      (isRoll ? "roll" : "action") +
      '">' +
      (this.deadline && !isRoll ? '<span id="rollClock"></span>' : "") +
      prompt +
      "</div>";
    const dye = colors[this.active.i];
    const target = this.tiles[this.destination];
    const point = target && projectLot(target);
    main.innerHTML =
      (count >= 5
        ? '<div class="landscape world' + map + '" aria-hidden="true"></div>'
        : "") +
      '<div class="stage shape' +
      count +
      (window.models ? "" : " flat") +
      '" style="--dye:' +
      dye +
      ";--plot:" +
      plotWidth() +
      'cqw">' +
      '<div class="island" style="clip-path:polygon(' +
      polygon +
      ')"></div>' +
      this.tiles.map((c) => cell(this, c)).join("") +
      (point
        ? `<svg class="landingArrow" viewBox="0 0 32 36" style="${toScreen(point.x, point.z)}" role="img" aria-label="${target.name()}"><path d="M10 3h12v12h7L16 33 3 15h7Z" fill="var(--dye)" stroke="#fff8ce" stroke-width="3" stroke-linejoin="round"/></svg>`
        : "") +
      '<div class="tableCenter ' +
      (this.drawing || this.card || (q && !isRoll) ? "decision" : "") +
      '"><div class="diceBox ' +
      (this.rolling ? "toss" : "") +
      '" aria-label="' +
      (this.rolling ? caption : total) +
      '">' +
      this.dice.map(cube).join("") +
      "</div>" +
      (this.drawing
        ? ""
        : this.card
          ? '<div class="ticket">' +
            (Object.values(cardNames).includes(this.card) ? chanceIcon : "✦ ") +
            this.card() +
            "</div>"
          : q
            ? controls
            : '<div class="result">' + caption + "</div>") +
      "</div>" +
      (window.models
        ? ""
        : this.alive
            .map(
              (a) =>
                '<div class="fallback" id="pawn' +
                a.i +
                '">' +
                face(a.id) +
                "</div>",
            )
            .join("")) +
      "</div>" +
      (this.bulletin ? resultNotice(this.bulletin) : "") +
      (this.drawing
        ? '<div class="fortuneOverlay" role="status">' +
          fortuneDraw(this) +
          "</div>"
        : "") +
      (this.notice
        ? '<div id="bankruptcy" role="alert">' + this.notice.text() + "</div>"
        : "") +
      (this.players.some(
        (a) => a.afk && !a.out && (!this.remote || a.i === this.me),
      )
        ? '<div id="autoPlay">' +
          t(
            "Auto-play · Tap to resume",
            "Máy đang chơi thay · Chạm để trở lại",
          ) +
          "</div>"
        : "") +
      '<div class="clock">' +
      maps()[map] +
      " · " +
      t("Lap ", "Vòng ") +
      (this.active.laps + 1) +
      " · " +
      t("Round ", "Lượt ") +
      this.round +
      '　◷ <span id="clock"></span></div>' +
      '<div class="console"><div class="scores seats' +
      count +
      '">' +
      this.players
        .map((a) =>
          btn(
            face(a.avatarId) +
              "<div><strong>" +
              (a.frozen && !a.out ? "❄ " : "") +
              (a.detained ? "🔒 " : a.pendingTrip ? "✈️ " : "") +
              a.name() +
              (this.remote && a.i === this.me ? t(" · You", " · Bạn") : "") +
              (teamSize > 1
                ? ' <b class="teamMark">' +
                  String.fromCharCode(65 + a.team) +
                  "</b>"
                : "") +
              (a.bot ? " · " + t("Bot", "Máy") : a.afk ? " · AFK" : "") +
              "</strong><em>" +
              (a.out ? t("Bankrupt", "Phá sản") : money(a.cash)) +
              "</em></div><span>⌂ " +
              this.owned(a).length +
              "</span>",
            "inspectPlayer(" + a.i + ")",
            "score " +
              (a === p ? "current" : "") +
              " seat" +
              a.i +
              (a.frozen && !a.out ? " frozen" : "") +
              (a.disconnected ? " disconnected" : ""),
          ),
        )
        .join("") +
      "</div>" +
      btn(
        this.logs
          .slice(0, 1)
          .map((f) => f())
          .join("<br>"),
        "historyPanel()",
        "journal",
      ) +
      (isRoll && buttons.length > 1
        ? '<div class="turnExtras">' + buttons.slice(1).join("") + "</div>"
        : "") +
      '<div class="row">' +
      btn(t("Log", "Nhật ký"), "historyPanel()", "compactLog") +
      btn(t("Rules", "Luật chơi"), "help()") +
      btn(vi ? "EN" : "VI", "language(!vi)") +
      boardView.buttons() +
      "</div></div>";
    if (q?.form) updateFinance();
    if (!this.rolling && !this.drawing && !this.card && (!q || isRoll))
      diceArt.draw($(".diceBox"), this.dice, 1);
    if (window.models) window.models.build(this);
    else this.drawTokens();
    if (this.impact || this.bulletin?.kind === "event") boardEffects(this);
    this.tick();
  },
  finish(winner, reason = "time") {
    if (this.done) return;
    this.done = true;
    this.reason = reason;
    clearInterval(this.clock);
    sfx.stop("monopoly", "coins", "debit");
    this.cancel?.();
    window.models?.clear();
    modal.close();
    this.rank(winner);
    const won =
      this.players.find((p) => (this.remote ? p.i === this.me : !p.key))
        ?.team === this.winningTeam;
    if (won && (!this.remote || db.lastWin !== this.remote)) {
      db.wins = Number(db.wins || 0) + 1;
      if (this.remote) db.lastWin = this.remote;
    }
    sfx.play(won ? "win" : "loss");
    this.results();
  },
  results() {
    boardView.exit();
    main.className = "world";
    main.innerHTML =
      '<div class="panel"><h1>🏆 ' +
      (teamSize > 1 ? teamName(this.ranking[0]) : this.ranking[0].name()) +
      "</h1><h3>" +
      (teamSize > 1 && this.reason === "survival"
        ? t("Last team standing", "Đội cuối cùng còn lại")
        : winLabels[this.reason]()) +
      "</h3>" +
      (teamSize > 1
        ? "<p>" +
          t("Team net worth", "Tổng tài sản đội") +
          " · " +
          money(this.teamTotals.get(this.winningTeam) ?? 0) +
          "</p>"
        : "") +
      (this.notice ? "<p>" + this.notice.text() + "</p>" : "") +
      this.ranking
        .map(
          (p) =>
            "<p>" +
            (teamSize > 1 ? teamName(p) + " · " : "") +
            p.name() +
            " · " +
            (p.out ? t("Bankrupt", "Phá sản") : money(this.worth(p))) +
            "</p>",
        )
        .join("") +
      btn(t("Back", "Quay lại"), "menu()") +
      " " +
      btn(t("Game log", "Nhật ký"), "historyPanel()") +
      " " +
      (this.remote
        ? online.host
          ? btn(t("Back to lobby", "Về sảnh phòng"), "online.again()", "green")
          : t("Waiting for the host", "Chờ chủ phòng")
        : btn(t("Play again", "Chơi lại"), "start()", "green")) +
      "</div>";
  },
});
function resultNotice({ kind, title, lines }) {
  return `<div class="fortuneOverlay" role="status" aria-live="polite"><section class="fortuneCard outcome ${kind}">
   ${kind === "event" || kind === "monopoly" ? '<svg class="trophy" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#804214" stroke-width="3" stroke-linejoin="round"><path d="M22 14H5q0 22 21 22m16-22h17q0 22-21 22" fill="none" stroke="#db8d0a" stroke-width="5"/><path fill="#ffb51c" d="M28 35h8v16l10 3v5H18v-5l10-3z"/><path fill="#ffdb4e" d="M15 8h34q-1 32-17 32T15 8Z"/></g><path fill="#fc8900" d="m32 12 3 7 8 1-6 6 1 8-6-4-6 4 1-8-6-6 8-1Z"/></svg>' : kind === "auction" ? '<svg class="gavel" viewBox="0 0 48 48" aria-hidden="true"><path d="M7 41h21M9 36h17M17 19l20 17" stroke="#834315" stroke-width="6" stroke-linecap="round"/><g transform="rotate(40 18 17)" fill="#a35a20" stroke="#66350f" stroke-width="1.5"><rect x="9" y="5" width="18" height="24" rx="4"/><rect x="5" y="3" width="26" height="6" rx="2" fill="#f6b43f"/><rect x="5" y="25" width="26" height="6" rx="2" fill="#f6b43f"/></g></svg>' : chanceIcon}
   <h3>${title()}</h3>
   ${lines.map((f) => "<p>" + f() + "</p>").join("")}
   </section></div>`;
}
function fortuneDraw(g) {
  const cup =
    '<div class="fortuneCup">' +
    Array.from(
      { length: 9 },
      (_, n) => '<i style="--n:' + (n - 4) + '"></i>',
    ).join("") +
    "<b>福</b></div>";
  if (g.drawing === "shake") return cup;
  return (
    '<div class="fortuneCard ' +
    g.drawing +
    '">' +
    chanceIcon +
    "<small>" +
    specials.chance() +
    "</small><strong>" +
    g.card() +
    "</strong></div>"
  );
}
document.addEventListener(
  "pointerdown",
  () => {
    if (!match || match.done) return;
    match.resume();
    $("#autoPlay")?.remove();
  },
  true,
);
home();
