// Monetary values use USD units internally. Localized text is resolved at render time.
const L = (en, vi) => () => t(en, vi);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Reject the tail so each index has the same number of byte values.
function randomIndex(limit) {
  if (!globalThis.crypto?.getRandomValues)
    return Math.floor(Math.random() * limit);
  const sample = new Uint8Array(1);
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= 256 - (256 % limit));
  return sample[0] % limit;
}
const die = () => 1 + randomIndex(6);
function rollDice(player, size = 2, table = null) {
  if (size === 1) return [die()];
  // 23/300 = 7.67%. Decide the category once so repeat suppression
  // cannot change the probability of earning an extra turn.
  const pair = randomIndex(3) === 0 && randomIndex(100) < 23;
  const recent = (player.recentTotals ??= []);
  const shared = table ? (table.recentTotals ??= []) : [];
  let a, b;
  for (let attempt = 0; attempt < 2; attempt++) {
    a = die();
    b = pair ? a : 1 + ((a + randomIndex(5)) % 6);
    if (!recent.includes(a + b) && !shared.includes(a + b)) break;
  }
  for (const history of [recent, shared]) {
    history.unshift(a + b);
    history.length = Math.min(3, history.length);
  }
  return [a, b];
}
const stopped = Symbol("stopped");
const eventName = () =>
  t(
    [
      "Champions League",
      "Military parade",
      "Witches’ Festival",
      "Imperial examination",
    ][map],
    [
      "Champions League",
      "Tổ chức diễu binh",
      "Lễ hội của các phù thủy",
      "Tổ chức thi trạng nguyên",
    ][map],
  );
const jailName = () =>
  t(
    ["Island", "Jail", "Haunted forest", "Dungeon"][map],
    ["Đảo", "Tù", "Rừng ma quái", "Ngục tối"][map],
  );
const specials = {
  start: L("Start", "Xuất phát"),
  tax: L("Tax", "Thuế"),
  chance: L("Chance", "Cơ hội"),
  travel: L("Travel", "Du lịch"),
  event: eventName,
  jail: jailName,
  gift: L("Gift", "Quà"),
};
const beachPrice = 250;
function levelName(level) {
  return level === 0
    ? t("Land", "Đất")
    : level === 4
      ? t("Hotel", "Khách sạn")
      : t("Level ", "Cấp ") + level;
}
function assetValue(c) {
  return c.type === "city" ? c.price * (1 + c.level / 2) : c.price;
}
const buyoutPrice = (c) => Math.ceil((assetValue(c) * 18) / 10);
const elements = [
  L("Earth", "Đất"),
  L("Wind", "Gió"),
  L("Fire", "Lửa"),
  L("Water", "Nước"),
  L("Metal", "Kim"),
  L("Dark", "Ám"),
  L("Light", "Quang"),
  L("Lightning", "Lôi"),
];
const winOptions = { line: true, triple: true, resort: true };
const winTargets = () =>
  count === 6
    ? { line: 2, triple: 4, resort: 5 }
    : { line: 1, triple: 3, resort: 4 };
const winLabels = {
  line: () =>
    count === 6
      ? t("Double Line Monopoly", "Độc quyền hai cạnh")
      : t("Line Monopoly", "Độc quyền một cạnh"),
  triple: () =>
    count === 6
      ? t("Quadruple Monopoly", "Độc quyền bốn nhóm màu")
      : t("Triple Monopoly", "Độc quyền ba nhóm màu"),
  resort: L("Resort Monopoly", "Độc quyền resort"),
  time: L("Time up · Highest net worth", "Hết giờ · Tài sản cao nhất"),
  survival: L("Last player standing", "Người cuối cùng còn lại"),
};
const winHints = {
  line: () =>
    t(
      `Own every city on ${winTargets().line} outer ${count === 6 ? "edges" : "edge"}, including shared corners.`,
      `Sở hữu mọi ô đất trên ${winTargets().line} cạnh ngoài, kể cả ô đất ở góc chung.`,
    ),
  triple: () =>
    t(
      `Complete ${winTargets().triple} color groups.`,
      `Sở hữu trọn ${winTargets().triple} bộ màu.`,
    ),
  resort: () =>
    t(
      `Own ${winTargets().resort} resorts.`,
      `Sở hữu ${winTargets().resort} resort.`,
    ),
};
const groupColors = [
  "#e14f42",
  "#2782e0",
  "#21965a",
  "#914bd4",
  "#f08b18",
  "#048c94",
  "#d73881",
  "#644035",
  "#384bbb",
  "#a2b424",
  "#612589",
  "#1484a7",
  "#cc465e",
  "#477350",
  "#aa6a18",
  "#4578ae",
  "#a93463",
];
// The original four-seat board uses contiguous groups within each edge.
// With five cities, keep the consecutive trio on its side of the gap.
function assignGroups(tiles) {
  const routes = new Map();
  for (const tile of tiles) {
    if (tile.type !== "city") continue;
    const key = tile.path ? -tile.path : tile.family;
    if (!routes.has(key)) routes.set(key, []);
    routes.get(key).push(tile);
  }
  let index = 0;
  for (const cities of routes.values()) {
    let from = 0;
    while (from < cities.length) {
      const left = cities.length - from;
      const splitAfterTwo =
        left === 5 && cities[from + 2].i > cities[from + 1].i + 1;
      const size = left === 2 || left === 4 || splitAfterTwo ? 2 : 3;
      for (const city of cities.slice(from, from + size)) city.group = index;
      index++;
      from += size;
    }
  }
}

const detentionLimit = 3;
function jailProgress(p) {
  return p.jailTurns >= detentionLimit
    ? t("Free next turn", "Lượt sau được ra miễn phí")
    : t("Turn ", "Lượt ") + (p.jailTurns + 1) + "/" + detentionLimit;
}
// Both endpoints belong to an edge. Neighbouring edges share their corner.
const boardShapes = {
  4: { cells: 9, radius: 59, angle: (-3 * Math.PI) / 4, scale: 0.7 },
  5: { cells: 8, radius: 46, angle: -Math.PI / 2, scale: 0.92 },
  6: { cells: 8, radius: 43, angle: 0, scale: 1 },
};
const crossingCells = 10;
const straightLabel = L("Straight", "Đi thẳng");
const acrossLabel = L("Across", "Đi ngang");

// Revisiting a junction after moving backwards keeps this lap's direction.
// A skipped junction still alternates from the last route actually taken.
function junctionDirection(p, c) {
  const last = p.junctions[c.i];
  if (!last) return undefined;
  return last.lap === p.laps ? last.across : !last.across;
}
function layout() {
  const { cells: side, radius, angle } = boardShapes[count];
  const steps = side - 1,
    ring = count * steps;
  const vertex = (k) => {
    const a = (k * Math.PI * 2) / count + angle;
    return {
      x: 50 + radius * Math.cos(a),
      y: (count === 5 ? 54 : 50) + radius * Math.sin(a),
    };
  };
  const stops = boardRoute(map, count);
  const corners = cornerIndices(map, count);
  // Price each crossing city like a central city on its specified outer edge.
  const priceEdges = [
    [0, 3, 0, 2, 0, 2, 6, 4],
    [2, 3, 0, 3, 5, 0, 1, 6],
  ];
  const referenceCities = [2, 10, 17, 22, 31, 39];
  const cells = [];
  function add(a, b, j, family, path = 0) {
    const length = path
      ? crossingCells - 1
      : (corners[family + 1] ?? ring) - corners[family];
    const u = j / length;
    const i = cells.length;
    const stop = stops[i];
    const { type } = stop;
    const name = stop.name ?? specials[type];
    // Non-city crossings use the interpolated position between endpoints.
    const priceEdge = path && priceEdges[path - 1][j - 1];
    const progress = priceEdge
      ? referenceCities[priceEdge - 1]
      : path
        ? a.i + u * (b.i - a.i)
        : i;
    // A steeper rise near the end of each board. Resorts have a fixed price.
    const distance = progress / (ring - 1);
    const price =
      type === "city"
        ? 200 + 10 * Math.round(50 * distance + 110 * distance ** 2)
        : type === "resort"
          ? beachPrice
          : 0;
    cells.push({
      i,
      ...stop,
      name,
      family,
      path,
      span: path ? 1 : steps / length,
      prevSpan:
        j === 0
          ? steps /
            (family === 0
              ? ring - corners.at(-1)
              : corners[family] - corners[family - 1])
          : 1,
      edges: path
        ? []
        : j === 0
          ? [(family + count - 1) % count, family]
          : [family],
      corner: !path && j === 0,
      next: path ? (j === length - 1 ? b.i : i + 1) : (i + 1) % ring,
      prev: path ? (j === 1 ? a.i : i - 1) : (i + ring - 1) % ring,
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      owner: null,
      level: 0,
      off: 0,
      price,
    });
  }
  for (let i = 0; i < ring; i++) {
    const k = corners.findLastIndex((start) => start <= i),
      j = i - corners[k];
    add(vertex(k), vertex(k + 1), j, k);
  }
  if (count === 6) {
    // Opposite corners feed two horizontal routes with shared entry and exit lots.
    const across = crossingCells - 1;
    for (const start of [0, ring / 2]) {
      const from = start + 2,
        to = start + ring / 2 - 2;
      const entry = cells[from];
      entry.fork = cells.length;
      for (let j = 1; j < across; j++) {
        add(entry, cells[to], j, entry.family, start === 0 ? 1 : 2);
      }
    }
  }
  if (count === 4) assignGroups(cells);
  return cells;
}
function stopMatch() {
  if (!match) return;
  clearInterval(match.clock);
  sfx.stop();
  match.cancel?.();
  window.models?.clear();
  match = null;
}
const automated = (p) => p.bot || p.afk;
const allied = (a, b) => a.team === b.team;
const loanLimit = (p) => 120 + 20 * p.laps;
const loanRate = (p) => 30 + 2 * Math.floor(p.laps / 5);
const repayment = (p, n) => Math.ceil((n * (100 + loanRate(p))) / 100);
function start() {
  if (!validRoom()) return lobby();
  stopMatch();
  sfx.enable();
  screenView = null;
  main.className = "world playing";
  match = new Match();
  match.run().catch((e) => {
    if (e !== stopped) throw e;
  });
}
class Match {
  constructor(replica = null) {
    this.players = replica ?? roster();
    this.tiles = layout();
    this.corners = this.tiles.filter((c) => c.corner);
    this.jailIndex = this.tiles.findIndex((c) => c.type === "jail");
    this.turn = replica ? 0 : randomIndex(this.players.length);
    this.stock = cardStock();
    this.first = this.turn;
    this.round = 1;
    this.dice = [1, 1];
    this.hasRolled = false;
    this.logs = [];
    const candidates = this.tiles.filter((c) => c.type === "city");
    this.festivals = [];
    for (let i = 0; !replica && i < festivalCount; i++) {
      const [city] = candidates.splice(
        Math.floor(Math.random() * candidates.length),
        1,
      );
      city.festival = true;
      this.festivals.push(city);
    }
    this.event = null;
    this.mult = 0;
    this.wins = { ...winOptions, resort: map !== 2 && winOptions.resort };
    this.lines = Array.from({ length: count }, (_, i) =>
      this.tiles.filter((c) => c.type === "city" && c.edges.includes(i)),
    );
    this.groups = [];
    for (const c of this.tiles)
      if (c.type === "city") (this.groups[c.group] ??= []).push(c);
    this.end = Date.now() + minutes * 60000;
    this.clock = setInterval(() => this.tick(), 500);
  }
  rank(winner) {
    const teams = new Map();
    for (const p of this.alive)
      teams.set(p.team, (teams.get(p.team) || 0) + this.worth(p));
    this.teamTotals = teams;
    this.winningTeam =
      winner?.team ?? [...teams].sort((a, b) => b[1] - a[1])[0]?.[0];
    this.ranking = [...this.players].sort(
      (a, b) =>
        Number(b.team === this.winningTeam) -
          Number(a.team === this.winningTeam) ||
        Number(b === winner) - Number(a === winner) ||
        Number(!!a.out) - Number(!!b.out) ||
        this.worth(b) - this.worth(a),
    );
  }
  get active() {
    return this.players[this.turn];
  }
  get alive() {
    return this.players.filter((p) => !p.out);
  }
  owned(p) {
    return this.tiles.filter((c) => c.owner === p);
  }
  fixedAssets(p) {
    return this.owned(p).reduce((v, c) => v + assetValue(c), 0);
  }
  // Only the six-seat board permits voluntary liquidation.
  spendable(p) {
    return p.cash + (count === 6 ? this.fixedAssets(p) : 0);
  }
  taxDue(p) {
    return Math.ceil(this.fixedAssets(p) / 10);
  }
  resorts(p) {
    return this.owned(p).filter((c) => c.type === "resort").length;
  }
  beachTier(owner) {
    return owner ? Math.min(4, Math.max(1, this.resorts(owner))) : 1;
  }
  modelLot(c) {
    if (c.type !== "resort" || map === 2) return c;
    return { ...c, family: 3, stone: this.beachTier(c.owner) - 1 };
  }
  completed(p) {
    return this.groups.filter((group) => group.every((c) => c.owner === p))
      .length;
  }
  completedLines(p) {
    return this.lines.filter(
      (row) => row.length && row.every((c) => c.owner === p),
    ).length;
  }
  monopoly(p) {
    if (this.wins.resort && this.resorts(p) >= winTargets().resort)
      return "resort";
    if (this.wins.triple && this.completed(p) >= winTargets().triple)
      return "triple";
    if (this.wins.line && this.completedLines(p) >= winTargets().line)
      return "line";
  }
  worth(p) {
    return p.cash + this.fixedAssets(p) - (p.debt?.amount || 0);
  }
  changeCash(p, delta) {
    p.cash += delta;
    if (delta && !p.bot) sfx.play(delta > 0 ? "coins" : "debit", p.i);
  }
  async announce(kind, title, lines) {
    this.bulletin = { kind, title, lines };
    this.paint();
    // Keep the result visible to every seat before opening the next decision.
    try {
      await this.wait(2400 + Math.min(3, lines.length - 1) * 450, false);
    } finally {
      this.bulletin = null;
    }
    this.paint();
  }
  log(f) {
    const entry = () => f();
    entry.round = this.round;
    this.logs.unshift(entry);
    this.logs.length = Math.min(this.logs.length, 150);
  }
  check() {
    if (match !== this || this.done) throw stopped;
  }
  async wait(ms, speedUp = true) {
    this.check();
    await new Promise((resolve) =>
      setTimeout(
        resolve,
        speedUp && db.fast === "yes" && automated(this.active) ? ms / 5 : ms,
      ),
    );
    this.check();
  }
  async ask(p, title, choices, bot = 0, form = null, chance = false) {
    this.check();
    if (!choices.length) {
      this.log(L("No valid target", "Không có mục tiêu phù hợp"));
      return null;
    }
    if (p.bot || (p.afk && !chance)) return choices[bot]?.[1] ?? choices[0][1];
    if (chance) this.deadline = Date.now() + 15000;
    else if (["roll", "try"].includes(choices[0][1]))
      this.deadline ??= Date.now() + 15000;
    this.question = { p, title, choices, form, bot, chance };
    const result = await new Promise((resolve, reject) => {
      this.cancel = () => reject(stopped);
      this.answer = (i) => {
        if (!this.question || !choices[i]) return;
        let result = choices[i][1];
        if (form?.type === "sale" && result !== "cancel" && !form.selected.size)
          return;
        if (
          form?.type === "element" &&
          result === "apply" &&
          form.selected.size !== form.limit
        )
          return;
        if (result === "customBid") {
          result = Number(form.input);
          if (
            !Number.isSafeInteger(result) ||
            result <= form.bid ||
            result > p.cash
          )
            return;
        }
        if (chance || result === "roll" || result === "try")
          this.deadline = null;
        this.question = null;
        this.cancel = null;
        this.answer = null;
        resolve(result);
      };
      this.paint();
    });
    this.check();
    this.paint();
    return result;
  }
  checkRollClock(now = Date.now()) {
    const q = this.question;
    if (!this.deadline || !q || q.p !== this.active || this.deadline > now)
      return;
    this.deadline = null;
    if (q.chance) {
      this.log(
        () =>
          q.p.name() +
          t(" · Time up, automatic choice", " · Hết giờ, máy chọn thay"),
      );
      return this.answer(q.bot);
    }
    const p = q.p;
    p.afk = true;
    this.log(
      () =>
        p.name() + t(" · Auto-play after 15 seconds", " · Tự chơi sau 15 giây"),
    );
    // Cancel optional purchases/transfers rather than committing an unfinished form.
    const cancel = q.choices.findIndex(
      ([, v]) => v === false || v === "cancel" || v === null,
    );
    this.answer(cancel >= 0 ? cancel : 0);
  }
  resume() {
    for (const p of this.players)
      if (p.afk) {
        p.afk = false;
        this.log(() => p.name() + t(" · Back in control", " · Đã trở lại"));
      }
  }
  async select(p, title, options, chance = false) {
    return this.ask(
      p,
      title,
      options.map((o) => [
        () => o.name() + (o.owner ? " · " + o.owner.name() : ""),
        o,
      ]),
      Math.floor(Math.random() * options.length),
      null,
      chance,
    );
  }
  get speed() {
    return db.fast === "yes" && automated(this.active);
  }
  rollOptions(p, jailed = false) {
    const normal = jailed ? "try" : "roll";
    if (!this.element(p, 1))
      return [
        [
          jailed
            ? L("Roll doubles", "Tung đôi")
            : L("Roll dice", "Tung xúc xắc"),
          normal,
        ],
      ];
    return [
      [L("Roll unchanged", "Tung giữ nguyên"), normal],
      [L("Roll −1 step", "Tung −1 bước"), "windDown"],
      [L("Roll +1 step", "Tung +1 bước"), "windUp"],
    ];
  }
  async toss(size = 2, doubles = 0, wind = 0) {
    this.wind = wind;
    this.destination = null;
    this.dice = rollDice(this.active, size, this);
    this.rollTime = 3000;
    this.rolling = true;
    this.paint();
    // Fast play shortens the pauses, but each participant still gets a full throw.
    // Both visual throws must settle before movement, even on a slow frame.
    await Promise.all([this.wait(this.rollTime, false), this.awaitDice?.()]);
    this.check();
    this.rolling = false;
    this.hasRolled = true;
    const raw = this.dice.reduce((a, b) => a + b);
    const total = raw + wind;
    const roller = this.active;
    const pair = this.dice[0] === this.dice[1];
    if (!roller.detained || pair)
      this.destination =
        pair && doubles === 2
          ? this.jailIndex
          : this.predict(roller, size === 1 ? -total : total);
    this.log(
      () =>
        roller.name() +
        t(" rolled ", " tung được ") +
        raw +
        (wind
          ? t(" · Wind ", " · Gió ") + (wind > 0 ? "+1" : "−1") + " → " + total
          : ""),
    );
    this.paint();
    await this.wait(850, false);
    await this.chargeLightning(roller);
    return total;
  }
  async chargeLightning(p) {
    const shrine = this.element(p, 7);
    if (!shrine) return;
    shrine.charge = ((shrine.charge ?? 0) + 1) % 6;
    if (shrine.charge) return;
    const rivals = this.alive.filter((q) => !allied(p, q));
    if (!rivals.length) return;
    const target = await this.select(
      p,
      L("Lightning · Stun one opponent", "Lôi · Chọn đối thủ để gây choáng"),
      rivals,
    );
    if (!target) return;
    target.skip++;
    sfx.play("event");
    this.log(
      () =>
        p.name() +
        " ⚡ " +
        target.name() +
        t(" skips one turn", " mất một lượt"),
    );
    this.paint();
  }
  async hop(p, to, duration = 215) {
    const from = this.tiles[p.pos];
    p.pos = to;
    this.motion = {
      p,
      from,
      to: this.tiles[to],
      duration: this.speed ? Math.max(40, duration / 4) : duration,
      start: performance.now(),
    };
    this.drawTokens();
    await this.wait(this.motion.duration, false);
    sfx.play("step");
    this.motion = null;
    this.drawTokens();
  }
  async forwardStep(p, to, duration) {
    p.trail.push(p.pos);
    await this.hop(p, to, duration);
    if (to === 0) await this.completeLap(p);
  }
  // Travel follows the perimeter unless the destination is on a crossing.
  // A traveller already on a crossing finishes that path first.
  route(from, destination) {
    const route = [];
    while (from !== destination) {
      const c = this.tiles[from];
      const takeFork =
        c.fork != null &&
        this.tiles[c.fork].path === this.tiles[destination].path;
      from = takeFork ? c.fork : c.next;
      route.push(from);
      if (route.length > this.tiles.length)
        throw new Error("Unreachable destination");
    }
    return route;
  }
  async advanceTo(p, destination) {
    const route = this.route(p.pos, destination);
    for (const to of route)
      await this.forwardStep(
        p,
        to,
        Math.max(65, Math.min(150, 2100 / route.length)),
      );
  }
  async leaveJunction(p, c, forceAcross) {
    // The crossing card explicitly sends the player across. Travel to a
    // destination uses advanceTo instead and doesn't consume a route choice.
    const across = forceAcross
      ? true
      : (junctionDirection(p, c) ??
        (await this.ask(
          p,
          L("Choose your first route", "Chọn hướng đi lần đầu"),
          [
            [straightLabel, false],
            [acrossLabel, true],
          ],
          die() % 2,
        )));
    p.junctions[c.i] = { lap: p.laps, across };
    const direction = across ? acrossLabel : straightLabel;
    this.log(() => p.name() + " · " + c.name() + " · " + direction());
    this.paint();
    return across ? c.fork : c.next;
  }
  // Simulate only known paths. At a new junction wait for the player's choice.
  predict(p, steps, cross = false) {
    let at = p.pos,
      laps = p.laps;
    for (let i = 0; i < Math.abs(steps); i++) {
      const c = this.tiles[at];
      if (steps < 0) {
        at = p.trail.at(-1 - i) ?? c.prev;
        continue;
      }
      if (c.fork != null) {
        const across =
          cross || junctionDirection({ junctions: p.junctions, laps }, c);
        if (across === undefined) return null;
        at = across ? c.fork : c.next;
        cross = false;
      } else at = c.next;
      if (at === 0) laps++;
    }
    return at;
  }
  async move(p, steps, cross = false) {
    const destination = this.predict(p, steps, cross);
    if (destination !== this.destination) {
      this.destination = destination;
      this.paint();
    }
    for (let j = 0; j < Math.abs(steps); j++) {
      const c = this.tiles[p.pos];
      if (steps < 0) {
        await this.hop(p, p.trail.pop() ?? c.prev);
        continue;
      }
      let to = c.next;
      if (c.fork != null) {
        to = await this.leaveJunction(p, c, cross);
        if (this.destination == null) {
          this.destination = this.predict(p, steps - j, cross);
          this.paint();
        }
        cross = false;
      }
      await this.forwardStep(p, to);
    }
    this.destination = null;
  }
  element(p, stone) {
    return (
      map === 2 &&
      p &&
      this.tiles.find(
        (c) => c.type === "resort" && c.stone === stone && c.owner === p,
      )
    );
  }
  reward(p, amount = bonus) {
    this.changeCash(p, amount);
    this.log(() => p.name() + " · " + specials.start() + " +" + money(amount));
  }
  lapReward(p) {
    return bonus + (this.element(p, 4) ? 50 : 0);
  }
  async completeLap(p) {
    p.laps++;
    for (const c of this.tiles) if (c.cursedBy === p) c.cursedBy = null;
    this.reward(p, this.lapReward(p));
    const dark = this.element(p, 5);
    if (!dark || p.laps < dark.nextCurseLap) return;
    dark.nextCurseLap += 2;
    const houses = this.tiles.filter(
      (c) =>
        c.type === "city" &&
        c.owner &&
        !allied(c.owner, p) &&
        c.level > 0 &&
        !c.cursedBy,
    );
    if (!houses.length)
      return this.log(
        L(
          "Dark · No enemy houses to curse",
          "Ám · Không có nhà đối thủ để nguyền",
        ),
      );
    const c = await this.select(
      p,
      L(
        "Dark · Curse a house for one lap",
        "Ám · Nguyền một nhà trong một vòng",
      ),
      houses,
    );
    if (!c) return;
    if (this.blocked(c)) return;
    c.cursedBy = p;
    this.log(() => p.name() + t(" cursed ", " nguyền ") + c.name());
  }
  async startBonus(p, chance = false) {
    const eligible = this.owned(p).filter(
      (c) => c.type === "city" && c.level >= 1 && c.level < 3,
    );
    if (!eligible.length) return;
    const offers = eligible.map((c) => [
      () => c.name() + " · " + levelName(c.level),
      c,
    ]);
    offers.push([L("Pass", "Bỏ qua"), null]);
    const c = await this.ask(
      p,
      L(
        "Start · Free upgrade to level 3",
        "Xuất phát · Nâng miễn phí lên cấp 3",
      ),
      offers,
      0,
      null,
      chance,
    );
    if (!c) return;
    c.level = 3;
    this.log(() => p.name() + " · " + c.name() + " ↑ " + levelName(3));
  }
  async jump(p, i) {
    p.trail = [];
    await this.hop(p, i);
  }
  async spell(kind, p, tiles, duration) {
    this.impact = { kind, player: p.i, tiles, duration, start: Date.now() };
    try {
      this.paint();
      await this.wait(duration, false);
    } finally {
      this.impact = null;
    }
  }
  async jail(p) {
    this.destination = null;
    if (p.pos !== this.jailIndex) await this.jump(p, this.jailIndex);
    p.pendingTrip = null;
    if (!p.detained || p.escape) p.jailTurns = 0;
    p.detained = !p.escape;
    if (p.escape) {
      p.escape--;
      this.log(() => p.name() + t(" used ", " dùng thẻ ") + cardNames.escape());
    } else {
      this.log(() => p.name() + " → " + jailName());
    }
  }
  blocked(c, area = new Set(), report = (f) => this.log(f)) {
    const owner = c.owner;
    if (!owner) return false;
    if (area.has(owner)) return true;
    if (c.guarded) c.guarded = false;
    else if (owner.shield) {
      owner.shield--;
      area.add(owner);
    } else return false;
    report(
      () =>
        owner.name() +
        " · " +
        cardNames.shield() +
        " · " +
        c.name() +
        t(" protected", " đã được bảo vệ"),
    );
    return true;
  }
  // Store tile IDs on the owner, so local play and online snapshots use
  // the same selection without circular references to tiles or players.
  releasePowers(c) {
    if (map !== 2 || !c.owner) return;
    if (c.type === "city") {
      for (const p of this.players) {
        p.earth = p.earth.filter((i) => i !== c.i);
        p.fire = p.fire.filter((i) => i !== c.i);
      }
    } else if (c.type === "resort") {
      const p = c.owner;
      if (c.stone === 0) {
        p.earth = [];
        p.earthHits = 0;
      }
      if (c.stone === 2) {
        p.fire = [];
        p.fireHits = 0;
      }
      if (c.stone === 3) {
        p.shield = 0;
        p.waterHits = 0;
      }
      if (c.stone === 5)
        for (const lot of this.tiles)
          if (lot.cursedBy === p) lot.cursedBy = null;
    }
  }
  async chooseSites(p, stone, renew = false) {
    if (![0, 2].includes(stone) || !this.element(p, stone)) return;
    const fire = stone === 2,
      key = fire ? "fire" : "earth";
    const fixed = renew ? [] : p[key];
    const lots = this.tiles.filter(
      (c) =>
        c.type === "city" &&
        c.owner &&
        (fire ? c.owner === p : !allied(p, c.owner)) &&
        !fixed.includes(c.i),
    );
    const limit = Math.min(lots.length, (fire ? 2 : 3) - fixed.length);
    if (limit <= 0) return;
    const sign = fire ? "+0.5" : "−0.5";
    const form = { type: "element", lots, limit, selected: new Set() };
    const title = () =>
      elements[stone]() +
      " · " +
      t("Choose ", "Chọn ") +
      limit +
      (fire
        ? t(" of your cities", " thành phố của bạn")
        : t(" rival cities", " thành phố đối thủ")) +
      " (" +
      sign +
      "×)";
    const choices = [
      [L("Confirm", "Xác nhận"), "apply"],
      [L("Auto pick", "Tự chọn"), "auto"],
    ];
    if (renew) choices.push([L("Keep current", "Giữ nguyên"), "cancel"]);
    const action = await this.ask(
      p,
      title,
      choices,
      1,
      form,
      p === this.active && !automated(p),
    );
    if (action === "cancel" || !this.element(p, stone)) return;
    // Bots and timed-out players use the highest base rents.
    const picked =
      action === "apply" && form.selected.size === limit
        ? [...form.selected]
        : lots
            .slice()
            .sort((a, b) => this.baseRent(b) - this.baseRent(a))
            .slice(0, limit);
    p[key] = [...fixed, ...picked.map((c) => c.i)];
    const names = p[key].map((i) => this.tiles[i].name);
    this.log(
      () =>
        p.name() +
        " · " +
        elements[stone]() +
        " " +
        sign +
        "× · " +
        names.map((n) => n()).join(", "),
    );
    this.paint();
  }
  async returnToStone(p, c) {
    if (c.stone === 3 && !p.shield) {
      p.waterHits++;
      if (p.waterHits === 2) {
        p.shield = 1;
        p.waterHits = 0;
      }
      this.log(
        p.shield
          ? L("Water · Shield restored", "Nước · Đã hồi khiên")
          : L("Water · Recharge 1/2", "Nước · Hồi khiên 1/2"),
      );
    }
    if (c.stone === 0 || c.stone === 2) {
      const key = c.stone === 0 ? "earthHits" : "fireHits";
      if (++p[key] === 2) {
        p[key] = 0;
        await this.chooseSites(p, c.stone, true);
      } else this.log(() => c.name() + " · 1/2");
    }
    this.paint();
  }
  clear(c) {
    this.releasePowers(c);
    c.guarded = false;
    // Losing the venue ends its bonus, but the next event keeps the match's progression.
    if (this.event === c) this.event = null;
    c.cursedBy = null;
    delete c.charge;
    c.owner = null;
    c.level = 0;
    c.off = 0;
  }
  // Compute only milestones changed by this deed, using the same rows and
  // thresholds as settlement. Capture the counts before writing the log.
  monopolyProgress(c, p) {
    const goal = winTargets();
    const lines = [];
    const won = this.monopoly(p);
    const progress = (key, n, label) => {
      const remaining = goal[key] - n;
      let hint;
      if (remaining <= 0) hint = L("Goal reached!", "Đã đạt mục tiêu!");
      else if (!won && remaining === 1)
        hint =
          key === "triple"
            ? L("One set from victory!", "Còn 1 bộ nữa để thắng!")
            : L("One resort from victory!", "Còn 1 resort nữa để thắng!");
      else if (!won && n >= 2)
        hint = L("Closing in on victory!", "Đang tiến gần đến chiến thắng!");
      lines.push(
        () =>
          p.name() +
          " · " +
          n +
          "/" +
          goal[key] +
          " " +
          label() +
          (hint ? " · " + hint() : ""),
      );
    };
    if (c.type === "resort" && this.wins.resort)
      progress("resort", this.resorts(p), L("resorts", "resort"));
    if (c.type !== "city") return lines;
    if (this.wins.triple && this.monopolyGroup(c))
      progress("triple", this.completed(p), L("color sets", "bộ độc quyền"));
    if (!this.wins.line) return lines;
    const complete = this.completedLines(p);
    for (const edge of c.edges) {
      const row = this.lines[edge];
      const owned = row.filter((lot) => lot.owner === p).length;
      if (owned * 2 <= row.length) continue;
      const left = row.length - owned;
      const detail = () => {
        if (!left)
          return (
            t("Sides completed ", "Đã độc quyền ") +
            complete +
            "/" +
            goal.line +
            t("", " cạnh")
          );
        if (!won && left === 1 && complete + 1 === goal.line)
          return t("One city from victory!", "Còn 1 ô nữa để thắng!");
        return (
          t("Need ", "Còn ") +
          left +
          t(" to complete this side", " ô để độc quyền cạnh này")
        );
      };
      lines.push(
        () =>
          p.name() +
          t(" · Side ", " · Cạnh ") +
          (edge + 1) +
          " · " +
          owned +
          "/" +
          row.length +
          t(" cities · ", " thành phố · ") +
          detail(),
      );
    }
    return lines;
  }
  async showProgress(lines) {
    if (lines.length)
      await this.announce(
        "monopoly",
        L("Monopoly progress", "Tiến độ độc quyền"),
        lines,
      );
  }
  transfer(c, p, report = (f) => this.log(f)) {
    const changed = c.owner !== p;
    if (changed) {
      this.releasePowers(c);
      delete c.charge;
      if (map === 2 && c.type === "resort" && c.stone === 3) {
        p.shield = 1;
        p.waterHits = 0;
      }
    }
    if (changed) c.guarded = false;
    c.owner = p;
    if (changed && this.monopolyGroup(c)) {
      sfx.play("monopoly");
      this.log(
        () =>
          p.name() +
          t(" · Color monopoly · ", " · Độc quyền bộ màu · ") +
          this.groups[c.group].map((lot) => lot.name()).join(", "),
      );
    }
    if (map === 2 && c.type === "resort" && c.stone === 5)
      c.nextCurseLap = p.laps + 2;
    if (!changed) return [];
    const lines = this.monopolyProgress(c, p);
    lines.forEach(report);
    return lines;
  }
  acquire(p, c, cost) {
    this.changeCash(p, -cost);
    const lines = this.transfer(c, p);
    c.level = 0;
    c.off = 0;
    if (map === 2 && c.type === "resort") {
      this.log(stoneText[c.stone]);
    }
    if (c.type === "resort")
      this.log(
        () => p.name() + t(" bought ", " mua ") + c.name() + " −" + money(cost),
      );
    return lines;
  }
  monopolyGroup(c, owner = c.owner) {
    return (
      c.type === "city" &&
      !!owner &&
      this.groups[c.group].every((o) => o === c || o.owner === owner)
    );
  }
  rentFactor(c, owner = c.owner) {
    if (c.type !== "city") return 1;
    return (
      1 +
      (c.festival ? 0.5 : 0) +
      (this.monopolyGroup(c, owner) ? 1 : 0) +
      (this.event === c ? this.mult : 0) +
      (map === 2 && owner && owner === c.owner
        ? (owner.fire.includes(c.i) ? 0.5 : 0) -
          (this.players.some((p) => p.earth.includes(c.i)) ? 0.5 : 0)
        : 0)
    );
  }
  baseRent(c, level = c.level) {
    return (c.price * (level === 0 ? 1 : 2 * level)) / 5;
  }
  rent(c) {
    if (c.cursedBy || c.off > this.round) return 0;
    if (c.type === "resort") {
      if (map === 2) return this.element(c.owner, 6) ? 100 : 75;
      return 50 * 2 ** (this.beachTier(c.owner) - 1);
    }
    return Math.ceil(this.baseRent(c) * this.rentFactor(c));
  }
  purchasePrice(p, c) {
    return c.price;
  }
  async property(p, c, onlyRent = false) {
    if (!onlyRent && map === 2 && c.type === "resort" && c.owner === p)
      return this.returnToStone(p, c);
    if (!onlyRent && (!c.owner || c.owner === p)) {
      const buying = !c.owner;
      const base = buying ? this.purchasePrice(p, c) : 0;
      // A hotel must be a separate landing, never part of buying level 3.
      const limit =
        c.type === "resort"
          ? 0
          : c.level === 3 && p.laps > 0
            ? 4
            : p.laps === 0
              ? 2
              : 3;
      const offers = [];
      const available =
        this.spendable(p) - (buying || count !== 6 ? 0 : assetValue(c));
      for (let level = buying ? 0 : c.level + 1; level <= limit; level++) {
        const cost = base + ((level - c.level) * c.price) / 2;
        if (cost > available) break;
        const label = () =>
          c.type === "resort"
            ? map === 2
              ? t("Buy element", "Mua nguyên tố")
              : t("Buy resort", "Mua khu nghỉ dưỡng")
            : levelName(level);
        offers.push([
          () =>
            label() +
            " · " +
            money(cost) +
            (cost > p.cash ? t(" · Sell first", " · Cần bán") : ""),
          { cost, level },
        ]);
      }
      if (!offers.length) return;
      const reserve = p.afk ? 0 : Math.max(150, c.price * 0.5);
      let choice = offers.findLastIndex(([, o]) => o.cost <= p.cash - reserve);
      if (choice < 0) choice = offers.length;
      offers.push([L("Pass", "Bỏ qua"), null]);
      const selected = await this.ask(
        p,
        c.type === "city"
          ? () =>
              c.name() +
              (c.festival ? t(" · Festival", " · Lễ hội") : "") +
              (this.monopolyGroup(c, p)
                ? t(" · Color monopoly", " · Đủ bộ màu")
                : "") +
              (this.rentFactor(c, p) > 1
                ? " ×" +
                  String(this.rentFactor(c, p)).replace(".", vi ? "," : ".")
                : "")
          : map === 2
            ? stoneText[c.stone]
            : c.name,
        offers,
        choice,
      );
      if (!selected) return;
      const { level, cost } = selected;
      if (!(await this.raiseFunds(p, cost, c.name, true, c))) return;
      let progress;
      if (buying) {
        progress = this.acquire(p, c, cost);
        if (map === 2 && c.type === "resort")
          await this.chooseSites(p, c.stone);
      } else this.changeCash(p, -cost);
      c.level = level;
      sfx.play("purchase");
      if (c.type === "city")
        this.log(
          () =>
            p.name() +
            (buying ? t(" bought ", " mua ") : t(" upgraded ", " nâng cấp ")) +
            c.name() +
            " · " +
            levelName(level) +
            " −" +
            money(cost),
        );
      if (buying) await this.showProgress(progress);
    } else if (c.owner && c.owner !== p) {
      if (allied(p, c.owner))
        return this.log(
          () =>
            p.name() +
            " · " +
            c.name() +
            t(" · Ally, no rent", " · Đồng đội, miễn thuê"),
        );
      await this.payRent(p, c);
      if (!onlyRent && !p.out && c.type === "city") await this.buyout(p, c);
    }
  }
  async payRent(p, c) {
    if (c.cursedBy)
      return this.log(
        () => c.name() + t(" · Cursed: no rent", " · Bị nguyền, miễn thuê"),
      );
    if (c.off > this.round)
      return this.log(
        () =>
          c.name() +
          " · " +
          cardNames.power() +
          t(" · No rent", " · Miễn thuê"),
      );
    if (p.free) {
      p.free--;
      return this.log(
        () => p.name() + " · " + cardNames.free() + " · " + c.name(),
      );
    }
    let fee = this.rent(c);
    if (p.half) {
      p.half--;
      fee /= 2;
      this.log(() => p.name() + " · " + cardNames.half() + " · " + c.name());
    }
    fee = Math.ceil(fee);
    const owner = c.owner;
    await this.pay(
      p,
      fee,
      () => t("Rent", "Tiền thuê") + " · " + c.name(),
      owner,
    );
  }
  async buyout(p, c) {
    if (c.type !== "city") return;
    const seller = c.owner;
    const price = buyoutPrice(c);
    if (!seller || allied(p, seller) || this.spendable(p) < price) return;
    const title = () =>
      c.name() +
      " · " +
      levelName(c.level) +
      " · " +
      seller.name() +
      (c.guarded || seller.shield ? " · 🛡 " + cardNames.shield() : "");
    const buy = await this.ask(
      p,
      title,
      [
        [
          () =>
            t("Buy out ×1.8 · ", "Mua lại ×1,8 · ") +
            money(price) +
            (price > p.cash ? t(" · Sell first", " · Cần bán") : ""),
          true,
        ],
        [L("Pass", "Bỏ qua"), false],
      ],
      p.cash >= price + 300 && (this.monopolyGroup(c, p) || this.event === c)
        ? 0
        : 1,
    );
    if (buy !== true || c.owner !== seller || this.blocked(c)) return;
    if (!(await this.raiseFunds(p, price, c.name, true)) || c.owner !== seller)
      return;
    this.changeCash(p, -price);
    this.changeCash(seller, price);
    const progress = this.transfer(c, p);
    sfx.play("purchase");
    this.log(
      () =>
        p.name() +
        t(" bought out ", " mua lại ") +
        c.name() +
        " −" +
        money(price) +
        " → " +
        seller.name() +
        " +" +
        money(price),
    );
    await this.showProgress(progress);
  }
  eventSites(p) {
    return this.owned(p).filter((c) => c.type === "city");
  }
  async hostEvent(p, chance = false) {
    sfx.play("event");
    const cities = this.eventSites(p);
    if (!cities.length) {
      const msg = L(
        "Buy a city first to host an event.",
        "Bạn cần sở hữu thành phố để tổ chức sự kiện.",
      );
      this.log(msg);
      this.card = msg;
      this.paint();
      await this.wait(1600);
      this.card = null;
      return;
    }
    const bonus = Math.min(10, this.mult + 1);
    const site = await this.ask(
      p,
      eventName,
      cities.map((c) => [() => c.name() + " +" + bonus + "×", c]),
      Math.floor(Math.random() * cities.length),
      null,
      chance,
    );
    if (!cities.includes(site) || site.owner !== p) return;
    this.mult = bonus;
    this.event = site;
    const line = () =>
      p.name() +
      " · " +
      site.name() +
      t(" · Rent +", " · Tiền thuê +") +
      bonus +
      "×";
    this.log(() => eventName() + " · " + line());
    await this.announce("event", eventName, [line]);
  }
  // Trips replace the next roll, including a bonus turn earned by doubles.
  bookTrip(p, kind) {
    p.pendingTrip = kind;
  }
  async depart(p) {
    const kind = p.pendingTrip;
    p.pendingTrip = null;
    if (kind === "world") {
      const host = this.event;
      if (!host?.owner) {
        this.log(L("Event ended", "Sự kiện đã kết thúc"));
        return false;
      }
      this.log(
        () => p.name() + " · " + cardNames.world() + " → " + host.name(),
      );
      await this.advanceTo(p, host.i);
      await this.property(p, host, true);
    } else {
      // A free ticket starts at the current square, without a detour via the airport.
      const moved = await this.travel(p, kind === "travel");
      if (!moved && kind === "paid") return false;
    }
    if (!this.settle()) {
      this.paint();
      await this.wait(760);
    }
    return true;
  }
  async travel(p, free = false) {
    const cost = free ? 0 : 50;
    if (this.spendable(p) < cost)
      return this.log(L("Not enough money to travel", "Không đủ tiền du lịch"));
    const destinations = this.tiles
      .filter((c) => c.price && c.i !== p.pos && (!c.owner || c.owner === p))
      .map((c) => ({ c, route: this.route(p.pos, c.i) }))
      .sort((a, b) => a.route.length - b.route.length);
    if (!destinations.length)
      return this.log(
        L("No destinations available", "Không có điểm đến phù hợp"),
      );
    const choices = destinations.map(({ c, route }) => [
      () =>
        c.name() +
        (c.owner ? t(" · Yours", " · Của bạn") : "") +
        (route.includes(0) ? " · 🚩 +" + money(this.lapReward(p)) : ""),
      c,
    ]);
    if (!free) choices.unshift([L("Stay", "Ở lại"), null]);
    const c = await this.ask(
      p,
      () => specials.travel() + " · " + money(cost),
      choices,
      Math.floor(Math.random() * choices.length),
      null,
      free,
    );
    if (!c) return;
    if (!(await this.raiseFunds(p, cost, specials.travel, true))) return;
    this.changeCash(p, -cost);
    if (cost)
      this.log(
        () =>
          p.name() +
          " · " +
          specials.travel() +
          " → " +
          c.name() +
          " −" +
          money(cost),
      );
    await this.advanceTo(p, c.i);
    await this.land(p);
    return true;
  }
  async land(p, chance = false) {
    const c = this.tiles[p.pos];
    this.log(() => p.name() + " → " + c.name());
    this.paint();
    if (c.trap) {
      delete c.trap;
      if (c.guarded && this.blocked(c)) return this.property(p, c);
      this.log(
        () =>
          p.name() +
          " · " +
          cardNames.trap() +
          " · " +
          c.name() +
          " → " +
          jailName(),
      );
      await this.spell("portal", p, [c.i, this.jailIndex], 2200);
      // The portals replace the normal hop. No lap bonus or intermediate tiles.
      p.trail = [];
      p.pos = this.jailIndex;
      await this.jail(p);
      this.paint();
      return;
    }
    if (c.price) return this.property(p, c);
    switch (c.type) {
      case "start":
        return this.startBonus(p, chance);
      case "chance":
        return drawCard(this, p);
      case "event":
        return this.hostEvent(p);
      case "tax": {
        const due = this.taxDue(p);
        p.tax = due;
        await this.pay(p, due, () => specials.tax() + " 10%");

        break;
      }
      case "travel":
        return this.bookTrip(p, "paid");
      case "jail":
        return this.jail(p);
      case "gift":
        this.changeCash(p, 300);
        this.log(() => specials.gift() + " +" + money(300));
        break;
    }
  }
  settle() {
    if (new Set(this.alive.map((p) => p.team)).size <= 1) {
      this.finish(this.alive[0], "survival");
      return true;
    }
    for (const p of this.alive) {
      const reason = this.monopoly(p);
      if (reason) {
        this.finish(p, reason);
        return true;
      }
    }
    return false;
  }
  // The amount due is fixed before a sale, even when it depends on assets.
  async pay(p, amount, reason, recipient = null, report = (f) => this.log(f)) {
    const due = Math.ceil(amount);
    await this.raiseFunds(p, due, reason);
    const paid = Math.min(due, Math.max(0, p.cash));
    this.changeCash(p, -paid);
    if (recipient) this.changeCash(recipient, paid);
    report(
      () =>
        reason() +
        " · " +
        p.name() +
        " −" +
        money(paid) +
        (recipient ? " → " + recipient.name() + " +" + money(paid) : ""),
    );
    if (paid < due) {
      p.out = true;
      for (const c of this.tiles) if (c.cursedBy === p) c.cursedBy = null;
      this.owned(p).forEach((c) => this.clear(c));
      const note = () =>
        p.name() +
        t(" bankrupt · Paid ", " phá sản · Đã trả ") +
        money(paid) +
        " / " +
        money(due) +
        (recipient ? " → " + recipient.name() : "");
      this.notice = { text: note, until: Date.now() + 4300 };
      if (!p.key && this.alive.length > 1 && !this.allies(p).length)
        sfx.play("loss");
      this.log(note);
      this.paint();
    }
    return paid;
  }
  async raiseFunds(p, due, reason, optional = false, protectedLot = null) {
    if (optional && count !== 6) return p.cash >= due;
    while (p.cash < due && this.owned(p).some((c) => c !== protectedLot)) {
      if (!(await this.sellAssets(p, due, reason, optional, protectedLot)))
        return false;
    }
    return p.cash >= due;
  }
  async sellAssets(p, due, reason, optional, protectedLot = null) {
    if (optional && count !== 6) return false;
    const lots = this.owned(p)
      .filter((c) => c !== protectedLot)
      .sort((a, b) => assetValue(a) - assetValue(b));
    const gap = due === null ? 0 : due - p.cash;
    // Start with a single lot covering the shortfall, or the most valuable lot.
    const suggested = lots.find((c) => assetValue(c) >= gap) ?? lots.at(-1);
    const form = { type: "sale", lots, due, selected: new Set([suggested]) };
    const options = [[L("Sell to bank", "Bán cho ngân hàng"), "bank"]];
    if (count >= 5) options.push([L("Auction", "Đấu giá"), "auction"]);
    if (optional) options.push([L("Cancel", "Hủy"), "cancel"]);
    const choice = await this.ask(
      p,
      () => p.name() + " · " + reason(),
      options,
      0,
      form,
    );
    if (choice === "cancel") return false;
    const batch = lots.filter((c) => form.selected.has(c) && c.owner === p);
    if (choice === "auction" && count >= 5) {
      for (const lot of batch) {
        await this.auction(lot);
        if (this.alive.some((q) => this.monopoly(q))) break;
      }
    } else {
      const proceeds = batch.reduce((sum, c) => sum + assetValue(c), 0);
      const sold = batch.map((c) => ({
        name: c.name,
        level: c.type === "city" ? c.level : null,
        price: assetValue(c),
      }));
      sfx.play("purchase");
      for (const lot of batch) this.clear(lot);
      this.changeCash(p, proceeds);
      this.log(
        () =>
          p.name() +
          t(" sold to bank · ", " bán cho ngân hàng · ") +
          sold
            .map(
              (o) =>
                o.name() +
                (o.level === null ? "" : " · " + levelName(o.level)) +
                " (" +
                money(o.price) +
                ")",
            )
            .join(", ") +
          " +" +
          money(proceeds),
      );
    }
    return true;
  }
  async auction(lot = null) {
    let c = lot;
    if (!c) {
      let lots = this.tiles.filter((c) => c.type === "city" && !c.owner);
      if (!lots.length) {
        const ranked = this.alive
          .map((p) => this.owned(p).filter((c) => c.type === "city"))
          .sort((a, b) => b.length - a.length);
        lots = pick(ranked.filter((a) => a.length === ranked[0].length));
      }
      c = pick(lots);
    }
    if (!c) return;
    const seller = c.owner,
      value = assetValue(c);
    this.log(() => t("Auction", "Đấu giá") + " · " + c.name());
    const pool = this.alive.filter((p) => p !== seller);
    let high = null,
      bid = 0;
    while (pool.length) {
      const p = pool.shift();
      if (p === high) break;
      if (p.cash <= bid) continue;
      const title = () => t("Auction · ", "Đấu giá · ") + c.name();
      const choices = [];
      const step = bid + 20;
      if (p.cash >= step)
        choices.push([() => "+ " + money(20) + " → " + money(step), step]);
      const budget = Math.min(p.cash, Math.ceil(value * (0.75 + p.i * 0.08)));
      const auto =
        budget > bid
          ? Math.min(budget, Math.max(step, Math.ceil(value * 0.65)))
          : 0;
      choices.push(
        [L("Place bid", "Trả giá"), automated(p) ? auto : "customBid"],
        [L("Withdraw", "Rút lui"), 0],
      );
      const botIndex = auto
        ? automated(p)
          ? choices.length - 2
          : 0
        : choices.length - 1;
      const offer = await this.ask(p, title, choices, botIndex, {
        type: "bid",
        lot: c,
        bid,
        high,
        value,
        input: "",
      });
      if (!Number.isSafeInteger(offer) || offer <= bid || offer > p.cash)
        continue;
      bid = offer;
      high = p;
      pool.push(p);
      this.log(() => p.name() + " · " + c.name() + " " + money(offer));
      this.paint();
      await this.wait(210);
    }
    let progress = [];
    if (high) {
      if (seller) this.changeCash(seller, bid);
      this.changeCash(high, -bid);
      progress = this.transfer(c, high);
      if (map === 2 && c.type === "resort")
        await this.chooseSites(high, c.stone);
      sfx.play("purchase");
      this.log(
        () =>
          t("Auction won by ", "Trúng đấu giá · ") +
          high.name() +
          " · " +
          c.name() +
          " −" +
          money(bid) +
          (seller ? " → " + seller.name() + " +" + money(bid) : ""),
      );
    } else this.log(() => c.name() + t(" · No bids", " · Không ai trả giá"));
    await this.announce(
      "auction",
      () => t("Auction · ", "Đấu giá · ") + c.name(),
      [
        high
          ? () =>
              high.name() +
              t(" won for ", " trúng đấu giá với giá ") +
              money(bid)
          : L("No bids", "Không ai trả giá"),
        ...progress,
      ],
    );
    return high;
  }
  allies(p) {
    return this.alive.filter((q) => p !== q && allied(p, q));
  }
  support(p, q, amount) {
    if (
      p !== this.active ||
      p.out ||
      p.helped ||
      !this.allies(p).includes(q) ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > Math.min(100, p.cash)
    )
      return false;
    p.helped = true;
    this.changeCash(p, -amount);
    this.changeCash(q, amount);
    sfx.play("purchase");
    this.log(
      () =>
        t("Team support · ", "Hỗ trợ đồng đội · ") +
        p.name() +
        " −" +
        money(amount) +
        " → " +
        q.name() +
        " +" +
        money(amount),
    );
    return true;
  }
  async takeTurn(p) {
    this.deadline = null;
    this.hasRolled = false;
    p.helped = false;
    const ally = this.allies(p).sort((a, b) => a.cash - b.cash)[0];
    if (automated(p) && ally && ally.cash < 500 && p.cash > 800)
      this.support(p, ally, 100);
    if (p.detained && p.jailTurns >= detentionLimit) {
      p.detained = false;
      p.jailTurns = 0;
      this.log(
        () => p.name() + t(" is released for free", " được thả miễn phí"),
      );
    }
    if (p.skip) {
      if (p.detained) p.jailTurns++;
      p.skip--;
      const frozen = p.frozen > 0;
      if (frozen) p.frozen--;
      this.log(
        () =>
          p.name() +
          (frozen
            ? t(" · Frozen · Misses a turn", " · Đóng băng · Mất một lượt")
            : t(" skips a turn", " mất lượt")),
      );
      this.paint();
      await this.wait(650);
      return;
    }
    if (!p.bot) sfx.play("ting", p.i);
    // Fill previously unavailable slots without changing existing picks.
    if (map === 2) {
      await this.chooseSites(p, 0);
      await this.chooseSites(p, 2);
    }
    if (p.pendingTrip && (await this.depart(p))) return;
    const delta = (action) =>
      action === "windDown" ? -1 : action === "windUp" ? 1 : 0;
    let releaseSteps = 0;
    while (p.detained) {
      const options = this.rollOptions(p, true);
      if (this.spendable(p) >= 200)
        options.push([() => t("Pay ", "Trả ") + money(200), "pay"]);
      const action = await this.ask(
        p,
        () => p.name() + " · " + jailName() + " · " + jailProgress(p),
        options,
        p.cash >= 700 ? options.length - 1 : 0,
      );
      if (action === "pay") {
        if (!(await this.raiseFunds(p, 200, jailName, true))) continue;
        this.changeCash(p, -200);
        this.log(() => p.name() + " · " + jailName() + " −" + money(200));
      } else {
        releaseSteps = await this.toss(2, 0, delta(action));
        if (this.dice[0] !== this.dice[1]) {
          const served = ++p.jailTurns;
          this.log(
            () =>
              p.name() +
              " · " +
              jailName() +
              " " +
              served +
              "/" +
              detentionLimit +
              (served === detentionLimit
                ? t(" · Free next turn", " · Lượt sau được ra miễn phí")
                : ""),
          );
          this.paint();
          await this.wait(800);
          return;
        }
        this.log(
          () =>
            p.name() +
            t(" rolled doubles and escaped", " tung đôi và thoát giam"),
        );
      }
      p.detained = false;
      p.jailTurns = 0;
    }
    let doubles = 0;
    while (true) {
      this.paint();
      let wind = 0;
      if (!automated(p) && !releaseSteps) {
        const choices = this.rollOptions(p);
        if (map === 1 && !p.debt && p.loans < 2)
          choices.push([L("Bank loan", "Vay ngân hàng"), "loan"]);
        if (!p.helped && p.cash > 0 && this.allies(p).length)
          choices.push([L("Help", "Hỗ trợ"), "help"]);
        if (count === 6 && this.owned(p).length)
          choices.push([L("Sell", "Bán"), "sell"]);
        const action = await this.ask(
          p,
          () =>
            this.element(p, 1)
              ? t("Wind · Choose before rolling", "Gió · Chọn trước khi tung")
              : doubles
                ? t("Doubles!", "Đôi!")
                : p.name(),
          choices,
        );
        wind = delta(action);
        if (action === "help") {
          this.aid = Math.min(p.cash, 100);
          const ally = await this.ask(
            p,
            L("Support one teammate", "Hỗ trợ một đồng đội"),
            [
              ...this.allies(p).map((q) => [
                () => q.name() + " · " + money(q.cash),
                q,
              ]),
              [L("Cancel", "Hủy"), null],
            ],
          );
          if (ally) this.support(p, ally, this.aid);
          this.aid = null;
          continue;
        }
        if (action === "sell") {
          await this.sellAssets(
            p,
            null,
            L("Sell property", "Bán tài sản"),
            true,
          );
          if (this.settle()) return;
          continue;
        }
        if (action === "loan") {
          this.loanAmount = 50;
          const amount = (await this.ask(
            p,
            () =>
              t("3 rounds · Interest ", "3 lượt chung · Lãi ") +
              loanRate(p) +
              "%",
            [
              [L("Confirm loan", "Xác nhận vay"), true],
              [L("Cancel", "Hủy"), false],
            ],
          ))
            ? this.loanAmount
            : 0;
          this.loanAmount = null;
          if (amount) {
            this.changeCash(p, amount);
            p.loans++;
            p.debt = {
              amount: repayment(p, amount),
              due: this.round + 3,
            };
            const debt = p.debt;
            this.log(
              () =>
                p.name() +
                t(" · Loan +", " · Vay +") +
                money(amount) +
                t(" · Repay ", " · Trả ") +
                money(debt.amount) +
                t(" in round ", " lượt ") +
                debt.due,
            );
          }
          continue;
        }
      }
      this.deadline = null;
      let steps = releaseSteps || (await this.toss(2, doubles, wind));
      if (
        !releaseSteps &&
        p.reroll &&
        (await this.ask(
          p,
          cardNames.reroll,
          [
            [L("Keep", "Giữ"), false],
            [cardNames.reroll, true],
          ],
          steps < 6 ? 1 : 0,
          null,
          true,
        ))
      ) {
        p.reroll--;
        this.log(
          () => p.name() + t(" used ", " dùng thẻ ") + cardNames.reroll(),
        );
        steps = await this.toss(2, doubles, wind);
      }
      const rolledDouble = this.dice[0] === this.dice[1];
      const pair = !releaseSteps && rolledDouble;
      if (pair && ++doubles === 3) {
        await this.jail(p);
        return;
      }
      await this.move(p, steps);
      await this.land(p);
      if (p.pendingTrip) {
        const kind = p.pendingTrip;
        const tripName = kind === "paid" ? specials.travel : cardNames[kind];
        this.log(
          () =>
            p.name() +
            " · " +
            tripName() +
            (rolledDouble
              ? t(" · Doubles! Leave now", " · Đôi! Đi ngay")
              : t(" · Next turn", " · Đi lượt sau")),
        );
        this.paint();
        await this.wait(950);
        if (!rolledDouble || (await this.depart(p))) return;
      }
      if (this.settle()) return;
      this.paint();
      await this.wait(760);
      if (
        !pair ||
        p.skip ||
        p.out ||
        this.alive.length <= 1 ||
        p.pos === this.jailIndex
      )
        return;
      if (!p.bot) sfx.play("ting", p.i);
    }
  }
  async run() {
    sfx.play("start");
    const first = this.active;
    this.log(() => first.name() + t(" goes first", " đi trước"));
    while (Date.now() < this.end) {
      for (let j = 0; j < this.players.length; j++) {
        this.turn = (this.first + j) % this.players.length;
        const p = this.active;
        if (p.out) continue;
        await this.takeTurn(p);
        if (this.done) return;
        this.check();
        if (this.settle()) return;
      }
      if (map === 3 && this.round % 2 === 0) {
        const poor = this.alive.sort(
          (a, b) => this.worth(a) - this.worth(b),
        )[0];
        this.changeCash(poor, 10);
        this.log(() => poor.name() + " +" + money(10));
      }
      if (count >= 5 && this.round % 3 === 0) {
        await this.auction();
        if (this.settle()) return;
      }
      this.round++;
      for (const p of this.alive)
        if (p.debt?.due === this.round) {
          const cost = p.debt.amount;
          await this.pay(p, cost, L("Loan repayment", "Trả nợ ngân hàng"));
          p.debt = null;
        }
      if (this.settle()) return;
    }
    this.finish();
  }
}
