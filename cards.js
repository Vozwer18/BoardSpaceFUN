const stoneText = [
  L(
    "Earth · Choose 3 rival cities for −0.5× rent. Retarget every 2 return visits.",
    "Đất · Chọn 3 thành phố đối thủ để giảm 0,5 hệ số thuê. Chọn lại sau mỗi 2 lần trở về ô Đất.",
  ),
  L(
    "Wind · Choose −1, 0 or +1 step before rolling. Doubles use the dice.",
    "Gió · Chọn −1, giữ nguyên hoặc +1 bước trước khi tung. Đôi tính theo xúc xắc.",
  ),
  L(
    "Fire · Choose 2 of your cities for +0.5× rent. Retarget every 2 return visits.",
    "Lửa · Chọn 2 thành phố của bạn để tăng 0,5 hệ số thuê. Chọn lại sau mỗi 2 lần trở về ô Lửa.",
  ),
  L(
    "Water · Shield all properties once. Visit twice after use to recharge.",
    "Nước · Bảo vệ toàn bộ tài sản một lần. Khi hết khiên, trở về ô Nước 2 lần để hồi khiên.",
  ),
  L("Metal · Extra 250 GEM each lap", "Kim · Thưởng thêm 250 GEM mỗi vòng"),
  L(
    "Dark · Every two laps, block rent on one enemy house until your next lap",
    "Ám · Mỗi hai vòng, chọn một nhà đối thủ để chặn tiền thuê trong một vòng",
  ),
  L(
    "Light · All your elements earn 500 GEM instead of 375",
    "Quang · Tăng tiền thuê mọi nguyên tố từ 375 lên 500 GEM",
  ),
  L(
    "Lightning · Every 6 rolls, stun one rival for a turn. Includes doubles and rerolls.",
    "Lôi · Cứ 6 lần tung, chọn một đối thủ mất 1 lượt. Tính cả tung đôi và tung lại.",
  ),
];
const cardNames = {
  lottery: L("Lottery win", "Trúng vé số"),
  refund: L("Tax refund", "Hoàn thuế"),
  free: L("Free rent", "Miễn tiền thuê"),
  escape: L("Get out of jail", "Thoát tù miễn phí"),
  travel: L("Free travel", "Du lịch miễn phí"),
  shield: L("Property shield", "Bảo vệ tài sản"),
  birthday: L("Birthday", "Quà sinh nhật"),
  tax: L("Pay tax", "Nộp thuế"),
  speed: L("Speeding", "Quá tốc độ"),
  crash: L("Traffic accident", "Gây tai nạn"),
  evasion: () => t("Tax evasion", "Trốn thuế") + " → " + jailName(),
  jail: L("Go to jail", "Đi tù"),
  fire: L("House fire", "Cháy nhà"),
  quake: L("Earthquake", "Động đất"),
  buy: L("Buyout", "Mua đứt"),
  pay: L("Compensation", "Bồi thường"),
  give: L("Give away property", "Bồi thường bằng đất"),
  power: L("Blackout", "Cắt điện"),
  half: L("Half rent", "Giảm 50% tiền thuê"),
  start: L("Back to start", "Về xuất phát"),
  world: L("World tour", "Du lịch thế giới"),
  reroll: L("Reroll", "Tung lại"),
  back: L("Move backwards", "Đi lùi"),
  stimulus: L("Stimulus", "Kích cầu kinh tế"),
  visit: L("Visit the mausoleum in Hanoi", "Thăm Lăng Bác ở Hà Nội"),
  theft: L("Pickpocket", "Móc túi"),
  scam: L("Scam", "Bị lừa đảo"),
  bus: L("Bus ride", "Xe đò"),
  sell: L("Sell to the bank", "Bán lại cho ngân hàng"),
  trap: L("Set a trap", "Bẫy phép thuật"),
  magic: L("Super spell", "Siêu phép thuật"),
  freeze: L("Freeze", "Đóng băng"),
  tower: L("Attend the Witches’ Festival", "Đến lễ hội của các phù thủy"),
  remove: L("Redevelopment", "Đền bù giải tỏa"),
  accuse: L("False accusation", "Vu cáo"),
  exam: L("Exam travel allowance", "Lộ phí đi thi"),
  sale: L("Half-price buyout", "Đại hạ giá"),
  cross: L("Cross the board", "Đi hết lối ngang"),
};
// The same localized instruction appears on the ticket and in the log.
const cardEffects = {
  lottery: () => "+" + money(20),
  refund: L(
    "Recover your last tax payment",
    "Nhận lại khoản thuế đã đóng gần nhất",
  ),
  free: L("Skip the next rent payment", "Miễn lần trả tiền thuê tiếp theo"),
  escape: L(
    "Automatically escape the next detention",
    "Tự động thoát lần giam tiếp theo",
  ),
  travel: L(
    "Choose a free or own lot next turn, immediately on doubles",
    "Lượt sau chọn ô trống hoặc của bạn. Tung đôi đi ngay",
  ),
  shield: L(
    "Protect one of your properties from one attack",
    "Chọn một ô của bạn để chặn một lần tấn công",
  ),
  birthday: () =>
    t("Each other player pays you ", "Mỗi người khác trả bạn ") + money(2),
  tax: L("Pay 10% of property value", "Nộp 10% giá trị tài sản cố định"),
  speed: () => "−" + money(10),
  crash: () => "−" + money(30),
  evasion: () =>
    "−" +
    money(60) +
    t(" and go directly to detention", " và đi thẳng tới ô giam"),
  jail: () => t("Go directly to ", "Đi thẳng tới ") + jailName(),
  fire: L(
    "Lower an enemy house by one level",
    "Chọn nhà đối thủ để hạ một cấp",
  ),
  quake: L(
    "Clear one rival city and its buildings",
    "Chọn một thành phố của đối thủ để xóa quyền sở hữu và công trình",
  ),
  buy: L(
    "Choose a rival city to buy at land price",
    "Chọn thành phố đối thủ để mua lại theo giá đất",
  ),
  pay: () =>
    t("Choose a rival to receive ", "Chọn đối thủ để trả ") + money(10),
  give: L(
    "Choose your city and the rival who receives it",
    "Chọn thành phố của bạn rồi chọn đối thủ nhận ô",
  ),
  power: L(
    "Choose a rival city to block rent for 3 rounds",
    "Chọn thành phố đối thủ để ngừng thu tiền thuê trong 3 lượt chung",
  ),
  half: L("Pay half of your next rent", "Chỉ trả một nửa tiền thuê lần tới"),
  start: L(
    "Collect a lap bonus and upgrade an eligible house",
    "Nhận thưởng vòng và nâng một nhà cấp 1 hoặc 2 lên cấp 3 nếu có",
  ),
  world: L(
    "Visit the event next turn, immediately on doubles",
    "Đến ô sự kiện lượt sau. Tung đôi đi ngay",
  ),
  reroll: L("Keep this ticket to reroll once", "Giữ thẻ để tung lại một lần"),
  back: L(
    "Roll one die and move back that many spaces",
    "Tung một xúc xắc và lùi theo số điểm",
  ),
  stimulus: () => t("Everyone gets ", "Mỗi người nhận ") + money(5),
  visit: L(
    "Travel to Hanoi without resolving the lot",
    "Đến Hà Nội, bỏ qua hiệu ứng ô",
  ),
  theft: L("Lose 10% of cash on hand", "Mất 10% tiền mặt hiện có"),
  scam: L("Lose 15% of net worth", "Mất 15% tổng tài sản"),
  bus: () =>
    t("Move 1–3 spaces either way for ", "Tiến hoặc lùi 1–3 ô với giá ") +
    money(3),
  sell: L(
    "Choose one property to sell at full value",
    "Chọn một ô bán cho ngân hàng theo giá gốc cả đất và nhà",
  ),
  trap: L(
    "Choose a tile to send its next visitor to jail",
    "Chọn ô đặt bẫy đưa người dừng chân tiếp theo vào ô giam",
  ),
  magic: L(
    "Choose a tile to downgrade adjacent rival houses",
    "Chọn một ô để hạ một cấp nhà đối thủ hai bên",
  ),
  freeze: L("Choose a rival to miss one turn", "Chọn đối thủ mất một lượt"),
  tower: L(
    "Move to the festival and choose your host city",
    "Đến lễ hội và chọn thành phố của bạn để tổ chức",
  ),
  remove: L(
    "Choose one property to sell for 3× its value",
    "Chọn một ô bán với giá gấp ba giá trị tài sản",
  ),
  accuse: L(
    "Choose a rival to send directly to jail",
    "Chọn đối thủ để đưa thẳng vào ô giam",
  ),
  exam: () =>
    t("Each other player pays the host ", "Mỗi người khác trả chủ ô sự kiện ") +
    money(5),
  sale: L(
    "Choose a rival city to buy at half land price",
    "Chọn ô đối thủ để mua với nửa giá đất",
  ),
  cross: L(
    "Choose an entrance and travel across the board",
    "Chọn lối vào và đi hết đường ngang",
  ),
};
const ticketText = (key) => () => cardNames[key]() + " · " + cardEffects[key]();
function makeDeck() {
  const common =
    "lottery refund free escape travel shield birthday tax speed crash scam evasion jail fire quake buy pay give half start world reroll back stimulus".split(
      " ",
    );
  if (map < 2) common.push("power");
  const extras = [
    [],
    ["visit", "theft", "bus", "sell"],
    ["trap", "magic", "freeze", "tower"],
    ["remove", "accuse", "exam"],
  ];
  return [
    ...common,
    ...extras[map],
    ...(count >= 5 ? ["sale"] : []),
    ...(count === 6 ? ["cross"] : []),
  ];
}
// One shared stock per match. Counts are copies, not relative odds between pools.
const copies = {
  lottery: 2,
  refund: 2,
  free: 4,
  escape: 3,
  travel: 1,
  shield: 2,
  birthday: 4,
  tax: 4,
  speed: 2,
  crash: 1,
  evasion: 1,
  jail: 3,
  fire: 2,
  quake: 2,
  buy: 2,
  pay: 4,
  give: 1,
  power: 2,
  half: 2,
  start: 3,
  world: 1,
  reroll: 2,
  back: 2,
  stimulus: 2,
  visit: 2,
  theft: 2,
  scam: 2,
  bus: 1,
  sell: 2,
  trap: 3,
  magic: 1,
  freeze: 2,
  tower: 2,
  remove: 2,
  accuse: 2,
  exam: 1,
  sale: 2,
  cross: 2,
};
const extraSix = {
  escape: 5,
  birthday: 2,
  power: 1,
  quake: 2,
  fire: 3,
  speed: 1,
  crash: 1,
  evasion: 1,
  half: 4,
  stimulus: 2,
  shield: 3,
};
const adverse = new Set(
  "tax speed crash evasion jail pay give world back theft scam sell exam".split(
    " ",
  ),
);
function cardStock() {
  return Object.fromEntries(
    makeDeck().map((k) => [
      k,
      copies[k] +
        (k === "scam" && count >= 5 ? 1 : 0) +
        (count === 6 ? extraSix[k] || 0 : 0),
    ]),
  );
}
function takeCard(g, p) {
  const pools = [[], []];
  for (const k of availableCards(g, p)) {
    const pool = pools[Number(adverse.has(k))];
    for (let n = 0; n < g.stock[k]; n++) pool.push(k);
  }
  const valid = pools.filter((pool) => pool.length);
  if (!valid.length) return null;
  const pool = valid[randomIndex(valid.length)];
  const key = pool[randomIndex(pool.length)];
  g.stock[key]--;
  return key;
}
// Only offer events for which the required targets currently exist.
function availableCards(g, p) {
  const enemy = (c) => c.owner && !allied(c.owner, p);
  const city = (c) => c.type === "city" && enemy(c);
  const house = (c) => city(c) && c.level > 0;
  const owns = g.owned(p).some((c) => c.type === "city");
  const funds = g.spendable(p);
  const possible = {
    shield: g.owned(p).some((c) => !c.guarded),
    refund: p.tax > 0,
    world: !!g.event?.owner,
    tower: g.eventSites(p).length > 0,
    exam: !!g.event?.owner,
    fire: g.tiles.some(house),
    magic: g.tiles.some(house),
    quake: g.tiles.some(city),
    power: g.tiles.some((c) => city(c) && c.off <= g.round),
    buy: g.tiles.some((c) => city(c) && funds >= c.price),
    sale: g.tiles.some((c) => city(c) && funds >= c.price / 2),
    give: owns,
    sell: owns,
    remove: owns,
    bus: funds >= 3,
    trap: g.tiles.some((c) => !c.trap && c.type !== "jail"),
  };
  return makeDeck().filter(
    (key) => g.stock[key] > 0 && possible[key] !== false,
  );
}
// Resolve shields first. Show the intact buildings to every seat before
// changing any of them, including simultaneous hits from the Magic card.
async function attack(g, targets, kind, report = (f) => g.log(f)) {
  const blocked = new Set();
  const lots = [targets]
    .flat()
    .filter(
      (c) => c.type === "city" && c.owner && !g.blocked(c, blocked, report),
    );
  if (!lots.length) return;
  g.impact = { kind, tiles: lots.map((c) => c.i) };
  try {
    g.paint();
    await g.wait(1600, false);
  } finally {
    g.impact = null;
  }
  for (const lot of lots) damage(g, lot, kind, report);
}
function damage(g, c, kind, report) {
  if (c.type !== "city") return;
  const p = c.owner;
  const before = assetValue(c);
  if (kind === "power") c.off = g.round + 3;
  else if (kind === "quake") g.clear(c);
  else c.level = Math.max(0, c.level - 1);
  const loss = before - (c.owner ? assetValue(c) : 0),
    level = c.level;
  report(
    () =>
      cardNames[kind]() +
      " · " +
      p.name() +
      " · " +
      c.name() +
      (kind === "power"
        ? t(" · No rent for 3 rounds", " · Mất tiền thuê 3 lượt chung")
        : (kind === "quake"
            ? t(" · Destroyed", " · Mất ô")
            : " → " + levelName(level)) +
          t(" · Assets −", " · Tài sản −") +
          money(loss)),
  );
}
async function drawCard(g, p) {
  const key = takeCard(g, p);
  if (key) {
    g.drawing = "shake";
    g.paint();
    sfx.play("shake");
    await g.wait(1350, false);
    g.drawing = adverse.has(key) ? "bad" : "good";
    g.card = ticketText(key);
    sfx.play("card");
  } else {
    g.card = L(
      "No Chance tickets left for you",
      "Không còn phiếu cơ hội cho bạn chọn",
    );
  }
  const title = g.card;
  g.log(() => p.name() + " · ✦ " + title());
  g.paint();
  await g.wait(key ? 2700 : 1650, false);
  g.drawing = null;
  g.card = null;
  if (key) await applyCard(g, p, key);
}
async function applyCard(g, p, key) {
  const lines = [];
  const report = (f) => {
    g.log(f);
    lines.push(f);
  };
  await resolveCard(g, p, key, report);
  if (lines.length)
    await g.announce(
      "chance",
      () => p.name() + " · " + specials.chance(),
      lines,
    );
}
async function resolveCard(g, p, key, report) {
  const title = cardNames[key],
    others = g.alive.filter((q) => q !== p);
  const decision = ticketText(key);
  const opponent = () =>
    g.select(
      p,
      decision,
      others.filter((q) => !allied(p, q)),
      true,
    );
  const target = (filter) =>
    g.select(p, decision, g.tiles.filter(filter), true);
  const enemy = (c) => c.owner && !allied(c.owner, p);
  function credit(amount, lot) {
    g.changeCash(p, amount);
    report(
      () =>
        p.name() +
        " · " +
        title() +
        (lot ? " · " + lot.name() : "") +
        " " +
        (amount >= 0 ? "+" : "−") +
        money(Math.abs(amount)),
    );
  }
  const deltas = {
    lottery: 20,
    refund: p.tax,
    speed: -10,
    crash: -30,

    theft: -Math.ceil(Math.max(0, p.cash) / 10),
    scam: -Math.ceil((Math.max(0, g.worth(p)) * 15) / 100),
  };
  if (key in deltas) {
    const delta = deltas[key];
    if (delta >= 0) return credit(delta);
    await g.pay(p, -delta, title, null, report);

    return;
  }
  switch (key) {
    case "evasion":
      await g.pay(p, 60, title, null, report);
      if (!p.out) return g.jail(p);
      break;
    case "free":
    case "half":

    case "escape":
    case "reroll":
      p[key]++;
      g.log(() => p.name() + t(" received ", " nhận thẻ ") + title());
      break;
    case "shield": {
      const c = await target((c) => c.owner === p && !c.guarded);
      if (c) {
        c.guarded = true;
        report(() => p.name() + " · " + title() + " → " + c.name());
      }
      break;
    }
    case "birthday":
      for (const q of others) await g.pay(q, 2, title, p, report);
      break;
    case "stimulus":
      g.alive.forEach((q) => g.changeCash(q, 5));
      report(
        () => title() + t(" · Each player +", " · Mỗi người +") + money(5),
      );
      break;
    case "tax":
      await g.jump(p, g.tiles.find((c) => c.type === "tax" && !c.path).i);
      return g.land(p);
    case "travel":
      return g.bookTrip(p, key);
    case "jail":
      return g.jail(p);
    case "start":
      await g.advanceTo(p, 0);
      return g.land(p, true);
    case "visit": {
      const dest = g.tiles.find((c) => c.mausoleum);
      report(() => p.name() + " · " + title() + " → " + dest.name());
      return g.advanceTo(p, dest.i);
    }
    case "world":
      if (g.event?.owner) return g.bookTrip(p, key);
      report(L("No event yet", "Chưa có sự kiện"));
      break;
    case "fire":
    case "quake":
    case "power": {
      const c = await target(
        (c) =>
          enemy(c) &&
          c.type === "city" &&
          (key !== "fire" || c.level > 0) &&
          (key !== "power" || c.off <= g.round),
      );
      if (c) await attack(g, c, key, report);
      break;
    }
    case "buy":
    case "sale": {
      const factor = key === "sale" ? 0.5 : 1;
      const funds = g.spendable(p);
      const c = await target(
        (c) => c.type === "city" && enemy(c) && funds >= c.price * factor,
      );
      if (!c) break;
      if (g.blocked(c, undefined, report)) break;
      const price = c.price * factor;
      if (!(await g.raiseFunds(p, price, title, true))) break;
      const seller = c.owner;
      g.changeCash(seller, price);
      g.changeCash(p, -price);
      report(
        () =>
          title() +
          " · " +
          c.name() +
          " · " +
          p.name() +
          " −" +
          money(price) +
          " → " +
          seller.name() +
          " +" +
          money(price),
      );
      g.transfer(c, p, report);
      sfx.play("purchase");
      break;
    }
    case "pay": {
      const q = await opponent();
      if (q) {
        await g.pay(p, 10, title, q, report);
      }
      break;
    }
    case "give": {
      const c = await target((c) => c.type === "city" && c.owner === p);
      if (c) {
        const q = await opponent();
        if (q) {
          const value = assetValue(c);
          g.transfer(c, q, report);
          report(
            () =>
              title() +
              " · " +
              c.name() +
              " · " +
              p.name() +
              " −" +
              money(value) +
              " → " +
              q.name() +
              " +" +
              money(value),
          );
        }
      }
      break;
    }
    case "back": {
      const steps = await g.toss(1);
      g.log(
        () => p.name() + " · " + title() + " · " + steps + t(" steps", " ô"),
      );
      await g.move(p, -steps);
      return g.land(p);
    }
    case "bus": {
      if (g.spendable(p) < 3) break;
      const steps = await g.ask(
        p,
        decision,
        [
          [L("Pass", "Bỏ qua"), 0],
          ...[-3, -2, -1, 1, 2, 3].map((n) => [
            () => String(n > 0 ? "+" + n : n),
            n,
          ]),
        ],
        4,
        null,
        true,
      );
      if (steps) {
        if (!(await g.raiseFunds(p, 3, title, true))) break;
        credit(-3);
        await g.move(p, steps);
        return g.land(p);
      }
      break;
    }
    case "sell":
    case "remove": {
      const c = await target((c) => c.type === "city" && c.owner === p);
      if (c) {
        credit(assetValue(c) * (key === "remove" ? 3 : 1), c);
        sfx.play("purchase");
        g.clear(c);
      }
      break;
    }
    case "freeze":
    case "accuse": {
      const q = await opponent();
      if (q) {
        report(
          () =>
            p.name() +
            " · " +
            title() +
            " → " +
            q.name() +
            (key === "freeze"
              ? t(" · Misses one turn", " · Mất một lượt")
              : ""),
        );
        if (key === "freeze") {
          q.skip++;
          q.frozen++;
          await g.spell("freeze", q, [q.pos], 1700);
        } else await g.jail(q);
      }
      break;
    }
    case "tower":
      await g.advanceTo(p, g.tiles.find((c) => c.type === "event").i);
      return g.hostEvent(p, true);
    case "trap": {
      const c = await target((c) => !c.trap && c.type !== "jail");
      if (c && !(c.guarded && g.blocked(c, undefined, report))) {
        c.trap = true;
        report(() => title() + " → " + c.name());
      }
      break;
    }
    case "magic": {
      const adjacent = (c) =>
        g.tiles.filter(
          (a) =>
            a.type === "city" &&
            enemy(a) &&
            a.level > 0 &&
            (a.i === c.next || c.i === a.next),
        );
      const c = await target((c) => adjacent(c).length);
      if (c) await attack(g, adjacent(c), "fire", report);
      break;
    }
    case "exam": {
      const host = g.event?.owner;
      if (host) {
        for (const q of g.alive)
          if (q !== host) {
            await g.pay(q, 5, title, host, report);
          }
      } else report(L("No exam host", "Chưa có chủ ô khoa thi"));
      break;
    }
    case "cross": {
      const paths = g.tiles.filter((c) => c.fork != null);
      const entry = await g.select(p, decision, paths, true);
      if (entry) {
        await g.advanceTo(p, entry.i);
        await g.move(p, crossingCells - 1, true);
        return g.land(p);
      }
      break;
    }
  }
}
