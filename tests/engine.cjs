const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const ctx = vm.createContext({
  console,
  localStorage: {},
  document: { querySelector: () => ({}) },
  setInterval: () => 0,
  window: {},
  performance,
  structuredClone,
  diceSource: JSON.parse(read("assets/dice-6.json")),
  clearInterval,
  assert: require("assert").strict,
});
function read(file) {
  return fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
}
for (const [, file] of read("index.html").matchAll(/<script src="(.*?)"/g)) {
  if (file === "table.js") break;
  vm.runInContext(read(file), ctx, { filename: file });
}
vm.runInContext("(" + suite.toString() + ")()", ctx).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
async function suite() {
  let seed = 253;
  Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  Match.prototype.paint = Match.prototype.drawTokens = () => {};
  Match.prototype.wait = async () => {};
  Match.prototype.finish = function (winner, reason = "time") {
    this.winner = winner;
    this.reason = reason;
    this.done = true;
  };
  let num = 0;
  const orders = [
    "Xuất phát|Reykjavík|Oslo|Stockholm|Reynisfjara|Copenhagen|London|Dublin|Đảo|Amsterdam|Vienna|Brussels|Cơ hội|Berlin|Grande Plage|Paris|Champions League|Venice|Navagio|Lisbon|Cơ hội|Barcelona|Rome|Milan|Du lịch|Sunny Beach|Moscow|Saint Petersburg|Cơ hội|Budapest|Thuế|Prague",
    "Xuất phát|Lai Châu|Điện Biên|Lào Cai|Sầm Sơn|Hòa Bình|Phú Thọ|Thái Nguyên|Tù|Bắc Ninh|Hải Phòng|Ninh Bình|Cơ hội|Quảng Ninh|Vịnh Hạ Long|Hà Giang|Tổ chức diễu binh|Thanh Hóa|Nghệ An|Hà Tĩnh|Cơ hội|Đà Nẵng|Mỹ Khê|Huế|Du lịch|Vĩnh Long|Thuế|Cà Mau|Cơ hội|TP.HCM|Phú Quốc|Hà Nội",
    "Xuất phát|Shadewick|Grimford|Ashveil|Đất|Mirefall|Bonewell|Specterly|Rừng ma quái|Hauntley|Gloamere|Nightport|Cơ hội|Hollowcrest|Gió|Wraithby|Lễ hội của các phù thủy|Ravenmoor|Nước|Cindergrave|Cơ hội|Mistholm|Duskmere|Dreadfen|Du lịch|Lửa|Gravewick|Mournstead|Cơ hội|Vesperfall|Thuế|Duskhollow",
    "Xuất phát|Biện Kinh|Lâm An|Kim Lăng|Tử Cấm Thành|Tô Châu|Tuyền Châu|Tây An|Ngục tối|Giang Lăng|Hàm Đan|Lâm Truy|Cơ hội|Hội Kê|Mạc Cao|Hồ Bắc|Tổ chức thi trạng nguyên|Thành Đô|Vân Nam|Giang Tô|Cơ hội|Thiểm Tây|Binh Mã Dũng|Phúc Kiến|Du lịch|Thượng Hải|Thuế|Quảng Đông|Cơ hội|Kinh Châu|Vạn Lý Trường Thành|Bắc Kinh",
  ];
  for (count of [4, 5, 6])
    for (map of [0, 1, 2, 3]) {
      resetSeats();
      seats[0].bot = true;
      const deck = makeDeck();
      assert.equal(deck.includes("power"), map < 2);
      assert.equal(deck.includes("sale"), count >= 5);
      assert.equal(deck.includes("cross"), count === 6);
      assert.equal(new Set(deck).size, deck.length);
      const tiles = layout();
      vi = true;
      if (count === 4) {
        assert.deepEqual(
          tiles.map((c) => c.name()),
          orders[map].split("|"),
        );
        assert.deepEqual(
          tiles.filter((c) => c.type === "resort").map((c) => c.i),
          map % 2 ? [4, 14, 22, 30] : [4, 14, 18, 25],
        );
        if (map === 2)
          assert.deepEqual(
            tiles.filter((c) => c.type === "resort").map((c) => c.stone),
            [0, 1, 3, 2],
          );
      }
      const lots = tiles.filter((c) => c.price);
      if (count === 4)
        assert(
          orders[map]
            .split("|")
            .every((name) => tiles.some((c) => c.name() === name)),
        );
      for (vi of [true, false]) {
        assert.equal(new Set(lots.map((c) => c.name())).size, lots.length);
        assert(tiles.every((c) => c.name()));
      }
      const steps = count === 4 ? 8 : 7;
      const ring = count * steps;
      assert.equal(tiles.length, ring + (count === 6 ? 16 : 0));
      assert.equal(tiles.filter((c) => c.corner).length, count);
      const indices = tiles.filter((c) => c.corner).map((c) => c.i);
      assert.deepEqual(
        indices,
        count === 4
          ? [0, 8, 16, 24]
          : count === 5
            ? [0, 7, 14, map === 1 ? 21 : 20, 28]
            : [0, 7, 14, 21, 28, 35],
      );
      for (let i = 0; i < count; i++) {
        const edge = tiles.slice(indices[i], indices[i + 1] ?? ring);
        edge.push(tiles[indices[(i + 1) % count]]);
        assert(edge.every((c) => c.edges.includes(i)));
        const distances = edge
          .slice(1)
          .map((c, j) => Math.hypot(c.x - edge[j].x, c.y - edge[j].y));
        assert(distances.every((d) => Math.abs(d - distances[0]) < 1e-6));
      }
      const demo = (match = new Match());
      assert(demo.groups.every((g) => g.length === 2 || g.length === 3));
      assert(demo.groups.length <= groupColors.length);
      assert.deepEqual(
        demo.groups.flat().sort((a, b) => a.i - b.i),
        demo.tiles.filter((c) => c.type === "city"),
      );
      for (const group of demo.groups) {
        assert(
          group.every(
            (c) =>
              (c.edges.includes(group[0].family) && c.path === group[0].path) ||
              (c.path && c.path === group[0].path),
          ),
        );
      }
      assert.equal(demo.groups.length, count === 4 ? 8 : count === 5 ? 9 : 16);
      if (count === 6) {
        assert.deepEqual(
          demo.groups[3].map((c) => c.i),
          [12, 13, 14],
        );
        assert.deepEqual(
          demo.groups[11].map((c) => c.i),
          [50, 51],
        );
        assert.deepEqual(
          demo.groups[15].map((c) => c.i),
          [47, 48, 49],
        );
      }
      if (count === 5)
        assert.deepEqual(
          demo.groups[1].map((c) => c.i),
          [5, 6, 7],
        );
      assert(!availableCards(demo, demo.active).includes("fire"));
      assert.equal(demo.taxDue(demo.active), 0);
      for (const key of ["line", "triple", "resort"]) {
        const game = (match = new Match()),
          buyer = game.players[1];
        game.wins = { line: false, triple: false, resort: false };
        const targets =
          key === "line"
            ? [...new Set(game.lines.slice(0, count === 6 ? 2 : 1).flat())]
            : key === "triple"
              ? game.groups.slice(0, count === 6 ? 4 : 3).flat()
              : game.tiles
                  .filter((c) => c.type === "resort")
                  .slice(0, count === 6 ? 5 : 4);
        for (const [i, c] of targets.entries()) {
          game.wins[key] = key !== "resort" || map !== 2;
          assert(!game.monopoly(buyer));
          game.wins[key] = false;
          game.acquire(buyer, c, 0);
          if (key === "resort" && map !== 2)
            assert.equal(game.rent(targets[0]), 50 * 2 ** Math.min(3, i));
        }
        assert(!game.settle());
        if (key === "resort" && map === 2) continue;
        game.wins[key] = true;
        assert(game.settle());
        assert.equal(game.reason, key);
        assert.equal(game.winner, buyer);
      }
      const taxes = (match = new Match()),
        owner = taxes.active;
      const plot = taxes.lines[1][0];
      taxes.acquire(owner, plot, 0);
      plot.level = 2;
      const beach = taxes.tiles.find((c) => c.type === "resort");
      taxes.acquire(owner, beach, 0);
      await applyCard(taxes, owner, "tax");
      assert.equal(owner.tax, Math.ceil((plot.price * 2 + beach.price) / 10));
      assert.equal(owner.cash, cash - owner.tax);
      await applyCard(taxes, owner, "refund");
      assert.equal(owner.cash, cash);
      await applyCard(taxes, owner, "evasion");
      assert.equal(owner.cash, cash - 60);
      assert.equal(owner.pos, count === 5 ? 14 : steps);
      assert.equal(owner.detained, true);
      const resorts = tiles.filter((c) => c.type === "resort");
      assert.equal(
        resorts.length,
        count === 6 ? 8 : count === 5 && map !== 2 ? 4 : count,
      );
      assert(resorts.every((c) => c.price === 250));
      if (map !== 2) {
        const [a, b] = demo.players;
        const beaches = demo.tiles.filter((c) => c.type === "resort");
        for (const [i, c] of beaches.entries()) {
          demo.acquire(a, c, 0);
          for (const owned of beaches.slice(0, i + 1)) {
            const model = demo.modelLot(owned);
            assert.equal(model.stone, Math.min(i, 3));
            assert.equal(model.family, demo.modelLot(c).family);
          }
        }
        demo.transfer(beaches[0], b);
        assert.equal(demo.modelLot(beaches[0]).stone, 0);
        assert.equal(
          demo.modelLot(beaches[1]).stone,
          Math.min(beaches.length - 2, 3),
        );
      }
      assert.equal(new Set(resorts.map((c) => c.name())).size, resorts.length);
      for (const resort of resorts)
        assert(resort.stone >= 0 && resort.stone < (map === 2 ? 8 : 4));

      assert.equal(
        tiles.filter((c) => c.type === "chance").length,
        count === 6 ? 7 : count === 4 ? 3 : 4,
      );
      for (let i = 0; i < ring; i++) {
        const a = tiles[i],
          b = tiles[(i + 1) % ring];
        assert.equal(a.next, b.i);
        assert.equal(b.prev, a.i);
        assert(
          Math.abs(
            Math.hypot(a.x - b.x, a.y - b.y) -
              Math.hypot(tiles[1].x - tiles[0].x, tiles[1].y - tiles[0].y) *
                a.span,
          ) < 1e-6,
        );
      }
      for (const k of new Set(deck)) {
        const g = (match = new Match()),
          p = g.active;
        const own = g.tiles.filter((c) => c.price);
        own.slice(0, 4).forEach((c) => g.acquire(p, c, 0));
        own.slice(4, 10).forEach((c) => g.acquire(g.players[1], c, 0));
        g.event = own[5];
        for (vi of [true, false]) g.tiles.forEach((c) => assert(c.name()));
        await applyCard(g, p, k);
        if (k === "visit") assert.equal(g.tiles[p.pos].name(), "Hanoi");
        if (k === "tax") assert.equal(g.tiles[p.pos].type, "tax");
        if (k === "tower") assert.equal(g.tiles[p.pos].type, "event");
        assert(
          g.players.every((q) => Number.isFinite(q.cash) && g.tiles[q.pos]),
        );
        num++;
      }
      for (let n = 0; n < 8; n++) {
        const g = (match = new Match());
        g.players[0].bot = false;
        g.ask = async (p, title, choices, i = 0) => choices[i]?.[1] ?? null;
        if (n === 0) g.wins = { line: false, triple: false, resort: false };
        // End the simulated clock after 25 rounds without waiting in real time.
        const turn = g.takeTurn.bind(g);
        g.takeTurn = async (p) => {
          if (g.round > 25) g.end = 0;
          await turn(p);
        };
        await g.run();
        assert(g.done);
        for (const p of g.players) assert(Number.isFinite(g.worth(p)));
      }
    }
  // Three unsuccessful detention turns, then an ordinary free turn.
  for (count of [4, 5, 6])
    for (map of [0, 1, 2, 3]) {
      resetSeats();
      const game = (match = new Match());
      const [p, q] = game.players;
      p.cash = 0;
      q.cash = 1000;
      let rolls = 0;
      game.toss = async () => {
        rolls++;
        game.dice = [1, 2];
        return 3;
      };
      game.ask = async (player, title, choices) => {
        if (player.detained) {
          assert.equal(choices[0][1], "try");
          assert.equal(choices.length, player === p ? 1 : 2);
          assert(title().includes(player.jailTurns + 1 + "/3"));
          return "try";
        }
        return choices[0][1] === "roll" ? "roll" : null;
      };
      await game.jail(p);
      await game.jail(q);
      for (let i = 1; i <= 3; i++) {
        await game.takeTurn(p);
        assert.equal(p.jailTurns, i);
        assert(p.detained);
        assert.equal(p.pos, game.jailIndex);
        assert.equal(q.jailTurns, 0);
      }
      await game.takeTurn(p);
      assert.equal(rolls, 4);
      assert(!p.detained);
      assert.equal(p.jailTurns, 0);
      assert.equal(p.cash, 0);
      assert.equal(p.pos, game.jailIndex + 3);
      for (let i = 0; i < 4; i++) await game.takeTurn(q);
      assert(!q.detained);
      assert.equal(q.cash, 1000);
      assert.equal(q.pos, game.jailIndex + 3);
      await game.jail(p);
      await game.takeTurn(p);
      assert.equal(p.jailTurns, 1);
    }
  // Both a profile photo and a mascot stay with the player after a swap.
  count = 4;
  map = 1;
  resetSeats();
  pic = 0;
  mascot = 7;
  [seats[0], seats[2]] = [seats[2], seats[0]];
  assert.equal(roster()[2].avatarId, 0);
  assert.equal(roster()[2].id, 7);
  assert.equal(roster()[0].avatarId, roster()[0].id);
  pic = -1;
  assert.equal(roster()[2].avatarId, 7);
  resetSeats();
  {
    vi = true;
    const game = (match = new Match());
    const [p, q] = game.players;
    assert.deepEqual(
      game.groups.map((group) => group.map((c) => c.name())),
      [
        ["Lai Châu", "Điện Biên", "Lào Cai"],
        ["Hòa Bình", "Phú Thọ", "Thái Nguyên"],
        ["Bắc Ninh", "Hải Phòng", "Ninh Bình"],
        ["Quảng Ninh", "Hà Giang"],
        ["Thanh Hóa", "Nghệ An", "Hà Tĩnh"],
        ["Đà Nẵng", "Huế"],
        ["Vĩnh Long", "Cà Mau"],
        ["TP.HCM", "Hà Nội"],
      ],
    );
    const first = game.tiles[1],
      last = game.tiles[31];
    game.acquire(p, first, 0);
    game.acquire(p, last, 0);
    assert.equal(game.completed(p), 0);
    assert(!game.monopolyGroup(first));
    for (const i of [0, 3, 7])
      for (const c of game.groups[i]) {
        if (!c.owner) game.acquire(p, c, 0);
        c.festival = false;
      }
    assert.equal(game.completed(p), 3);
    assert.equal(game.monopoly(p), "triple");
    assert.equal(game.rentFactor(first), 2);
    game.transfer(game.tiles[2], q);
    assert.equal(game.completed(p), 2);
    assert(!game.monopoly(p));
    assert.equal(game.rentFactor(first), 1);
  }
  // A player chooses only on the first departure from each junction.
  count = 6;
  resetSeats();
  for (map of [0, 1, 2, 3]) {
    const game = (match = new Match());
    const [first, second] = game.players;
    let prompts = 0;
    game.ask = async (p, title, choices) => {
      prompts++;
      assert.equal(p.laps, 0);
      return choices.find(
        ([, across]) => across === ((p === first) === (p.pos === 2)),
      )[1];
    };
    for (let lap = 0; lap < 3; lap++) {
      for (const p of [first, second]) {
        for (const [entry, exit] of [
          [2, 19],
          [23, 40],
        ]) {
          await game.move(p, entry - p.pos);
          assert.equal(p.pos, entry);
          const c = game.tiles[entry];
          const across = ((p === first) === (entry === 2)) === (lap % 2 === 0);
          const next = across ? c.fork : c.next;
          await game.move(p, 1);
          assert.equal(p.pos, next);
          await game.move(p, -1);
          assert.equal(p.pos, entry);
          await game.move(p, 1);
          assert.equal(p.pos, next);
          await game.move(p, across ? 8 : exit - entry - 1);
          assert.equal(p.pos, exit);
        }
        await game.move(p, 2);
        assert.equal(p.pos, 0);
        assert.equal(p.laps, lap + 1);
      }
      assert.equal(prompts, 4);
    }
    // Direct travel bypasses the fork. A crossing card overrides a mandatory
    // straight route, then the next regular lap takes the opposite direction.
    const entry = game.tiles[2];
    assert.equal(junctionDirection(first, entry), false);
    await game.advanceTo(first, entry.fork);
    assert.equal(junctionDirection(first, entry), false);
    await game.advanceTo(first, entry.i);
    assert.equal(junctionDirection(first, entry), false);
    await game.move(first, 9, true);
    assert.equal(first.pos, 19);
    await game.advanceTo(first, entry.i);
    await game.move(first, 1);
    assert.equal(first.pos, entry.next);
    assert.equal(prompts, 4);
    const fresh = new Match();
    assert.equal(
      junctionDirection(fresh.players[0], fresh.tiles[2]),
      undefined,
    );
  }
  count = 6;
  map = 2;
  resetSeats();
  const g = (match = new Match()),
    [a, b] = g.players;
  g.ask = async (p, title, choices) => choices[0][1];
  for (const [from, to] of [
    [2, 19],
    [23, 40],
  ]) {
    const entry = g.tiles[from];
    const line = [
      entry,
      ...g.tiles.filter((c) => c.path === g.tiles[entry.fork].path),
      g.tiles[to],
    ];
    assert.equal(line.length, 10);
    assert(line.every((c) => Math.abs(c.y - entry.y) < 1e-6));
    a.pos = from;
    await g.move(a, 9, true);
    assert.equal(a.pos, to);
    assert.equal(a.laps, 0);
    await g.move(a, -1);
    assert.equal(a.pos, line.at(-2).i);
    await g.move(a, -8);
    assert.equal(a.pos, from);
  }
  const cells = g.tiles.filter((c) => c.type === "city");
  g.acquire(a, cells[0], 0);
  a.shield = 1;
  await attack(g, cells[0], "quake");
  assert.equal(a.shield, 0);
  assert.equal(cells[0].owner, a);
  await attack(g, cells[0], "quake");
  assert.equal(cells[0].owner, null);
  g.acquire(
    a,
    g.tiles.find((c) => c.type === "resort" && c.stone === 0),
    0,
  );
  assert.deepEqual(a.earth, []);
  await g.property(a, cells[0]);
  assert.equal(a.cash, cash - cells[0].price);
  assert.deepEqual(a.earth, []);
  g.ask = async () => false; // Decline buyouts while testing rent tickets.
  b.free = 1;
  await g.property(b, cells[0]);
  assert.equal(b.cash, cash);
  assert.equal(b.free, 0);
  b.half = 1;
  await g.property(b, cells[0]);
  assert.equal(b.cash, cash - Math.ceil(g.rent(cells[0]) / 2));
  g.players.forEach((p) => (p.bot = true));
  delete g.ask;
  await g.auction();
  assert.equal(cells.filter((c) => c.owner).length, 2);
  cells.forEach((c) => g.acquire(a, c, 0));
  const before = g.players.reduce((sum, p) => sum + p.cash, 0);
  await g.auction();
  assert.equal(cells.filter((c) => c.owner !== a).length, 1);
  assert.equal(
    before,
    g.players.reduce((sum, p) => sum + p.cash, 0),
  );
  // Empty plots develop through three floors and a hotel in Europe.
  count = 4;
  map = 0;
  resetSeats();
  const europe = (match = new Match());
  const plots = europe.tiles.filter((c) => c.type === "city");
  assert.equal(new Set(plots.map((c) => c.family)).size, count);
  const city = plots[0];
  city.festival = plots[1].festival = false;
  let pickLevel = 2,
    levels = [];
  europe.ask = async (p, title, choices) => {
    levels = choices.slice(0, -1).map(([, o]) => o.level);
    return choices.find(([, o]) => o?.level === pickLevel)?.[1] ?? null;
  };
  const p = europe.active;
  await europe.property(p, city);
  assert.deepEqual(levels, [0, 1, 2]);
  assert.equal(city.level, 2);
  assert.equal(p.cash, cash - city.price * 2);
  assert.equal(europe.worth(p), cash);
  pickLevel = 3;
  await europe.property(p, city);
  assert.equal(city.level, 2);
  europe.round = 8;
  await europe.property(p, city);
  assert.equal(city.level, 2);
  p.pos = europe.tiles[0].prev;
  await europe.move(p, 2);
  assert.equal(p.laps, 1);
  assert.equal(europe.players.find((q) => q !== p).laps, 0);
  assert.equal(city.level, 2);
  assert.equal(p.cash, cash - 2 * city.price + bonus);
  p.cash -= bonus;
  await europe.property(p, city);
  assert.deepEqual(levels, [3]);
  assert.equal(city.level, 3);
  pickLevel = 4;
  await europe.property(p, city);
  assert.deepEqual(levels, [4]);
  assert.equal(city.level, 4);
  assert.equal(p.cash, cash - city.price * 3);
  assert.equal(europe.rent(city), Math.round(city.price * 1.6));
  await europe.property(p, plots[1]);
  assert.deepEqual(levels, [0, 1, 2, 3]);
  assert.equal(plots[1].owner, null);
  pickLevel = 0;
  await europe.property(p, plots[1]);
  assert.equal(plots[1].owner, p);
  assert.equal(plots[1].level, 0);
  assert.equal(europe.worth(p), cash);
  assert.equal(europe.rent(plots[1]), plots[1].price * 0.2);
  pickLevel = 1;
  await europe.property(p, plots[1]);
  await attack(europe, plots[1], "fire");
  assert.equal(plots[1].level, 0);
  assert.equal(plots[1].owner, p);
  pickLevel = 0;
  const beach = europe.tiles.find((c) => c.type === "resort");
  await europe.property(p, beach);
  assert.deepEqual(levels, [0]);
  assert.equal(beach.owner, p);
  assert.equal(europe.rent(beach), 50);
  p.cash = plots[2].price;
  await europe.property(p, plots[2]);
  assert.deepEqual(levels, [0]);
  assert.equal(p.cash, 0);
  const homeGame = (match = new Match());
  const builder = homeGame.active;
  const lots = homeGame.tiles.filter((c) => c.type === "city");
  for (let i = 0; i < 4; i++) {
    homeGame.acquire(builder, lots[i], 0);
    lots[i].level = i;
  }
  builder.pos = homeGame.tiles[0].prev;
  await homeGame.move(builder, 1);
  homeGame.ask = async (q, title, choices) => {
    assert.deepEqual(
      choices.map((x) => x[1]),
      [lots[1], lots[2], null],
    );
    return choices[1][1];
  };
  await homeGame.land(builder);
  assert.equal(builder.cash, cash + bonus);
  assert.deepEqual(
    lots.slice(0, 4).map((c) => c.level),
    [0, 1, 3, 3],
  );
  map = 2;
  count = 6;
  resetSeats();
  const magic = (match = new Match());
  const [mage, victim] = magic.players;
  const stones = magic.tiles
    .filter((c) => c.type === "resort")
    .sort((a, b) => a.stone - b.stone);
  const house = magic.tiles.find((c) => c.type === "city");
  house.festival = false;
  magic.acquire(victim, house, 0);
  house.level = 2;
  stones.slice(0, 6).forEach((c) => magic.acquire(mage, c, 0));
  assert.equal(magic.rent(stones[0]), 75);
  magic.acquire(mage, stones[6], 0);
  assert(stones.slice(0, 7).every((c) => magic.rent(c) === 100));
  assert(!magic.done);
  magic.ask = async (p, title, choices) => choices[0][1];
  magic.acquire(mage, stones[7], 0);
  magic.turn = 0;
  for (let i = 1; i <= 6; i++) {
    await magic.toss();
    assert.equal(victim.skip, i === 6 ? 1 : 0);
  }
  await magic.completeLap(mage);
  assert.equal(mage.cash, cash + bonus + 50);
  assert.equal(magic.rent(house), house.price * 0.8);
  await magic.completeLap(mage);
  assert.equal(house.cursedBy, mage);
  assert.equal(magic.rent(house), 0);
  await magic.property(mage, house, true);
  assert.equal(victim.cash, cash);
  await magic.completeLap(mage);
  assert.equal(magic.rent(house), house.price * 0.8);
  magic.transfer(stones[6], victim);
  assert.equal(magic.rent(stones[1]), 75);
  assert.equal(magic.rent(stones[6]), 100);
  // Dark restarts its two-lap counter when changing hands.
  magic.transfer(stones[5], victim);
  const other = magic.tiles.find((c) => c.type === "city" && !c.owner);
  magic.acquire(mage, other, 0);
  other.level = 1;
  await magic.completeLap(victim);
  assert(!other.cursedBy);
  await magic.completeLap(victim);
  assert.equal(mage.shield, 0);
  assert(!other.cursedBy);
  await magic.completeLap(victim);
  await magic.completeLap(victim);
  assert.equal(other.cursedBy, victim);
  await magic.completeLap(mage);
  assert.equal(magic.rent(other), 0);
  await magic.completeLap(victim);
  assert(magic.rent(other) > 0);
  const beforeRent = victim.cash;
  await magic.property(victim, stones[1]);
  assert.equal(victim.cash, beforeRent - 75);
  assert.deepEqual(mage.fire, []);
  count = 4;
  resetSeats();

  for (map of [0, 1, 2, 3]) {
    const game = (match = new Match());
    const buyer = game.active;
    const lot = game.tiles.find((c) => c.type === "city");
    game.round = 12;
    game.ask = async (p, title, choices) => choices.at(-2)[1];
    await game.property(buyer, lot);
    assert.equal(lot.level, 2);
    buyer.pos = 1;
    await game.move(buyer, -1);
    assert.equal(buyer.laps, 0);
    await game.property(buyer, lot);
    assert.equal(lot.level, 2);
    buyer.pos = game.tiles[0].prev;
    await game.move(buyer, 2);
    assert.equal(lot.level, 2);
    await game.property(buyer, lot);
    assert.equal(lot.level, 3);
    await game.property(buyer, lot);
    assert.equal(lot.level, 4);
  }

  for (count of [4, 5, 6]) {
    resetSeats();
    for (map of [0, 1, 2, 3]) {
      for (festivalCount of [2, 3, 4, 5]) {
        const game = (match = new Match());
        const cities = game.tiles.filter((c) => c.festival);
        assert.equal(cities.length, festivalCount);
        assert(cities.every((c) => c.type === "city"));
        const lots = game.tiles.filter((c) => c.type === "city" && !c.path);
        assert(lots.every((c, i) => !i || c.price > lots[i - 1].price));
        const c = cities[0],
          [owner, tenant] = game.players;
        const group = game.groups[c.group];
        game.acquire(owner, c, 0);
        const base = c.price / 5;
        assert.equal(game.rent(c), base * 1.5);
        for (const o of group) if (o !== c) game.acquire(owner, o, 0);
        assert.equal(game.rent(c), base * 2.5);
        game.ask = async () => c;
        for (let i = 1; i <= 5; i++) {
          await game.hostEvent(owner);
          assert.equal(game.rent(c), base * (i + 2.5));
        }
        await game.property(tenant, c);
        assert.equal(tenant.cash, cash - base * 7.5);
        game.transfer(
          group.find((o) => o !== c),
          tenant,
        );
        assert.equal(game.rent(c), base * 6.5);
        c.festival = false;
        game.event = null;
        assert.equal(game.rent(c), base);
      }
      const g = (match = new Match());
      const [p, q] = g.players;
      const travel = g.tiles.find((c) => c.type === "travel").i;
      p.pos = travel;
      const early = g.tiles[2],
        late = g.tiles.find((c) => c.i > travel && c.type === "city"),
        opponent = g.tiles[1];
      g.acquire(q, opponent, 0);
      g.acquire(p, early, 0);
      let target = late;
      g.ask = async (a, title, choices) => {
        if (title().startsWith(specials.travel())) {
          assert(!choices.some((x) => x[1] === opponent));
          assert(choices.some((x) => x[1] === early));
          assert(choices.some((x) => x[1] === late));
          return target;
        }
        return null;
      };
      await g.travel(p);
      assert.equal(p.pos, late.i);
      assert.equal(p.laps, 0);
      assert.equal(p.cash, cash - 50);
      p.pos = travel;
      target = early;
      await g.travel(p, true);
      assert.equal(p.laps, 1);
      assert.equal(p.pos, 2);
      assert.equal(p.cash, cash - 50 + bonus);
      if (count === 6) {
        assert(g.route(travel, 42).includes(0));
        assert(!g.route(travel, 50).includes(0));
        for (const c of g.tiles)
          if (c.price) assert.equal(g.route(travel, c.i).at(-1), c.i);
      }
      await applyCard(g, p, "start");
      assert.equal(p.laps, 2);
      assert.equal(p.cash, cash - 50 + 2 * bonus);
      p.pos = g.tiles[0].prev;
      await applyCard(g, p, "jail");
      assert.equal(p.cash, cash - 50 + 2 * bonus);
      assert.equal(p.laps, 2);
      assert.equal(p.pos, g.jailIndex);
      assert(p.detained);
      let dice = [1, 2],
        pay = false,
        throws = 0;
      g.toss = async () => {
        throws++;
        g.dice = dice;
        return dice[0] + dice[1];
      };
      g.ask = async (a, title, choices) =>
        choices[0][1] === "try" ? (pay ? "pay" : "try") : null;
      await g.takeTurn(p);
      assert(p.detained);
      assert.equal(p.pos, g.jailIndex);
      dice = [1, 1];
      await g.takeTurn(p);
      assert(!p.detained);
      assert.equal(p.pos, g.jailIndex + 2);
      assert.equal(throws, 2);
      await g.jail(p);
      pay = true;
      dice = [1, 2];
      const balance = p.cash;
      await g.takeTurn(p);
      assert.equal(p.cash, balance - 200);
      assert(!p.detained);
      assert.equal(p.pos, g.jailIndex + 3);
      p.cash = 199;
      await g.jail(p);
      g.ask = async (a, title, options) => {
        assert.equal(options.length, count === 6 && g.fixedAssets(p) ? 2 : 1);
        return options[0][1];
      };
      await g.takeTurn(p);
      assert(p.detained);
      assert.equal(p.cash, 199);
      p.escape = 1;
      await g.jail(p);
      assert.equal(p.escape, 0);
      assert(!p.detained);
    }
  }

  count = 4;
  map = 0;
  resetSeats();
  {
    const g = (match = new Match()),
      [p, q] = g.players;
    const [beach, city, other, second] = [4, 2, 5, 10].map((i) => g.tiles[i]);
    g.acquire(q, other, 0);
    g.acquire(p, beach, 0);
    g.ask = async () => assert.fail("No eligible event venues");
    await g.hostEvent(p);
    assert.equal(g.event, null);
    g.acquire(p, city, 0);
    g.acquire(p, second, 0);
    const venues = [city, second, other];
    const base = venues.map((c) => g.rentFactor(c));
    let target = city;
    g.ask = async (player, title, options) => {
      assert.deepEqual(
        options.map((o) => o[1].i),
        player === p ? [city.i, second.i] : [other.i],
      );
      for (const [label, c] of options)
        assert.equal(label(), c.name() + " +" + Math.min(g.mult + 1, 10) + "×");
      return target;
    };
    for (let n = 1; n <= 12; n++) {
      target = venues[(n - 1) % venues.length];
      await g.hostEvent(target.owner);
      assert.equal(g.event, target);
      assert.equal(g.mult, Math.min(n, 10));
      venues.forEach((c, i) =>
        assert.equal(g.rentFactor(c), base[i] + (c === target ? g.mult : 0)),
      );
      if (n === 1) {
        target = other;
        await g.hostEvent(p);
        assert.equal(g.event, city);
        assert.equal(g.mult, 1);
      }
    }
    g.clear(other);
    assert.equal(g.event, null);
    target = city;
    await g.hostEvent(p);
    assert.equal(g.mult, 10);
  }
  for (const kind of ["paid", "travel", "world"])
    for (const pair of [false, true]) {
      const g = (match = new Match()),
        [p, q] = g.players;
      p.bot = true;
      const landing = g.tiles.find(
        (c) => c.type === (kind === "paid" ? "travel" : "chance"),
      ).i;
      p.pos = landing - (pair ? 2 : 3);
      const host = g.tiles[17];
      g.acquire(q, host, 0);
      g.event = host;
      g.mult = 1;
      let rolls = 0;
      g.toss = async () => {
        assert.equal(++rolls, 1);
        g.dice = pair ? [1, 1] : [1, 2];
        return pair ? 2 : 3;
      };
      g.ask = async (player, title) =>
        title().startsWith(specials.travel()) ? g.tiles[26] : null;
      const random = Math.random;
      if (kind !== "paid") {
        const choices = availableCards(g, p);
        assert(choices.includes(kind));
        g.stock = { [kind]: 1 };
      }
      await g.takeTurn(p);
      Math.random = random;
      if (!pair) {
        assert.equal(p.pendingTrip, kind);
        assert.equal(p.pos, landing);
        assert.equal(p.cash, cash);
        await g.takeTurn(p);
      }
      assert.equal(p.pendingTrip, null);
      assert.equal(p.pos, kind === "world" ? host.i : 26);
      assert.equal(
        p.cash,
        cash - (kind === "paid" ? 50 : kind === "world" ? g.rent(host) : 0),
      );
      assert.equal(rolls, 1);
    }
  // Free travel starts at the chance tile, even if the airport is further ahead.
  for (count of [4, 5, 6]) {
    resetSeats();
    for (map of [0, 1, 2, 3]) {
      const g = (match = new Match()),
        [p, q] = g.players;
      g.wins = {};
      const origin = g.tiles.find((c) => c.type === "chance");
      p.pos = origin.i;
      let dest = g.tiles[origin.i + 2];
      g.ask = async (a, title) =>
        title().startsWith(specials.travel()) ? dest : null;
      await applyCard(g, p, "travel");
      await g.depart(p);
      assert.equal(p.pos, dest.i);
      assert.equal(p.laps, 0);
      assert.equal(p.cash, cash);
      assert.deepEqual(p.trail, [origin.i, origin.i + 1]);
      dest = g.tiles[2];
      await applyCard(g, p, "travel");
      await g.depart(p);
      assert.equal(p.pos, 2);
      assert.equal(p.laps, 1);
      assert.equal(p.cash, cash + bonus);

      const [a, b, c] = g.tiles.filter((c) => c.type === "city");
      p.cash = 1;
      g.acquire(p, a, 0);
      a.level = 2;
      g.acquire(p, b, 0);
      g.acquire(p, c, 0);
      const proceeds = a.price * 2 + b.price;
      assert.equal(g.taxDue(p), Math.ceil((proceeds + c.price) / 10));
      g.ask = async (player, title, choices, bot, form) => {
        assert.equal(player, p);
        assert.equal(form.type, "sale");
        assert.equal(
          choices.some((o) => o[1] === "auction"),
          count >= 5,
        );
        form.selected = new Set([a, b]);
        return "bank";
      };
      await g.pay(p, proceeds - 0.2, specials.tax, q);
      assert.equal(p.cash, 1);
      assert.equal(q.cash, cash + proceeds);
      assert.equal(a.owner, null);
      assert.equal(a.level, 0);
      assert.deepEqual(g.owned(p), [c]);
      assert(!g.settle());
      p.cash = 0;
      g.ask = async () => "bank";
      await applyCard(g, p, "speed");
      assert.equal(p.cash, c.price - 10);
      assert.equal(c.owner, null);
      assert(!g.settle());
      g.acquire(p, b, 0);
      const liquid = p.cash + b.price;
      const received = await g.pay(p, liquid + 1, specials.tax, q);
      assert.equal(received, liquid);
      g.settle();
      assert(p.out);
    }
  }
  for (count of [5, 6]) {
    map = 0;
    resetSeats();
    const g = (match = new Match()),
      [seller, buyer, next] = g.players;
    const plot = g.tiles[2];
    g.acquire(seller, plot, 0);
    plot.level = 2;
    seller.cash = 3;
    const notices = [];
    g.paint = () => {
      if (g.bulletin) notices.push(g.bulletin);
    };
    let sales = 0;
    g.ask = async (player, title, options, bot, form) => {
      if (form.type === "sale") {
        assert.equal(form.due, 150);
        sales++;
        return "auction";
      }
      assert.notEqual(player, seller);
      if (player === buyer && form.bid === 0) return 387;
      if (player === next) {
        assert.equal(form.bid, 387);
        assert.equal(options[0][1], 407);
        return options[0][1];
      }
      return 0;
    };
    await g.pay(seller, 150, specials.tax);
    assert.equal(sales, 1);
    assert.equal(plot.owner, next);
    assert.equal(plot.level, 2);
    assert.equal(next.cash, cash - 407);
    assert.equal(seller.cash, 260);
    assert.equal(notices[0].kind, "auction");
    assert(notices[0].title().includes(plot.name()));
    assert(notices[0].lines[0]().includes(next.name()));
    assert(notices[0].lines[0]().includes(money(407)));
    g.ask = async () => 0;
    await g.auction(plot);
    assert.equal(notices[1].lines[0](), t("No bids", "Không ai trả giá"));
    assert.equal(g.bulletin, null);
    assert.equal(plot.owner, next);
    assert.equal(next.cash, cash - 407);
  }
  {
    const seats = Array.from({ length: 4 }, () => ({})),
      table = {};
    const freq = Array(36).fill(0),
      repeat = [0, 0, 0],
      personal = [0, 0, 0];
    for (let k = 0; k < 72000; k++) {
      const player = seats[k % seats.length];
      const previous = [...(player.recentTotals ?? [])],
        shared = [...(table.recentTotals ?? [])];
      const [a, b] = rollDice(player, 2, table);
      freq[(a - 1) * 6 + b - 1]++;
      shared.forEach((n, i) => {
        if (n === a + b) repeat[i]++;
      });
      previous.forEach((n, i) => {
        if (n === a + b) personal[i]++;
      });
    }
    const doubles =
      freq.filter((_, i) => i % 7 === 0).reduce((a, b) => a + b) / 72000;
    console.log(
      "Dice sample",
      doubles,
      repeat.map((n) => n / 72000),
      personal.map((n) => n / 72000),
    );
    assert(freq.every((n) => n > 0));
    assert(doubles > 0.071 && doubles < 0.082);
    assert([...repeat, ...personal].every((n) => n > 0 && n < 5500));
  }
  // Check the visible landing artwork, including the supplied six, whose
  // last 27 frames use separate pip layers instead of the earlier shape.
  assert.equal((diceSource.op - diceSource.ip) / diceSource.fr, 3);
  for (let n = 1; n <= 6; n++) {
    const art = dieArtwork(diceSource, n);
    const layers = art.assets.find((a) => a.id === "comp_3").layers;
    const top = layers.find((l) => l.ind === 29);
    assert.equal(top.shapes.length, n);
    const finalTop =
      top.op === 80
        ? top.shapes.length
        : layers.filter((l) => l.refId === "comp_4" && l.op === 80).length;
    assert.equal(finalTop, n);
    const visible = [
      n,
      ...[31, 33].map((id) => layers.find((l) => l.ind === id).shapes.length),
    ];
    assert.equal(new Set(visible.flatMap((v) => [v, 7 - v])).size, 6);
    for (const group of top.shapes)
      for (const key of group.it[0].ks.k)
        assert(key.s[0].v.flat().every(Number.isFinite));
  }
  assert.equal(
    diceSource.layers.find((l) => l.nm === "re-master").ks.s.k[0],
    105,
  );
  for (const index of [0, 1]) {
    const poses = Array.from({ length: 101 }, (_, k) =>
      diePose(k / 100, index),
    );
    const final = poses.at(-1);
    assert(Math.max(...poses.map((p) => p.height)) > 1.8);
    assert(poses[65].dx * poses[80].dx > 0);
    assert(Math.abs(poses[65].dx) > Math.abs(poses[80].dx));
    assert.equal(poses[0].spin, -360);
    assert(poses.every((p, i) => !i || p.spin >= poses[i - 1].spin));
    assert(Math.abs(poses[47].spin + 180) < 1e-6);
    assert(
      poses.every(
        (p, i) =>
          !i ||
          (i <= 47
            ? p.height >= poses[i - 1].height
            : p.height <= poses[i - 1].height),
      ),
    );
    assert.equal(final.yaw, index === 0 ? 24 : -27);
    for (const key of ["spin", "height", "dx"])
      assert(Math.abs(final[key]) < 1e-6);
  }
  // Sparse seating does not alter the board or force the host to open.
  count = 6;
  map = 1;
  resetSeats();
  teamSize = 3;
  seats[1].empty = true;
  seats[4].empty = true;
  assert(validRoom());
  const starters = new Set();
  for (let n = 0; n < 80; n++) {
    const g = (match = new Match());
    assert.equal(g.tiles.length, 58);
    assert.equal(g.first, g.turn);
    starters.add(g.active.i);
  }
  assert.deepEqual([...starters].sort(), [0, 2, 3, 5]);
  {
    const g = (match = new Match());
    g.turn = 0;
    const [p, q, r, s] = g.players;
    const lot = g.lines[0][0];
    g.acquire(q, lot, 0);
    p.free = 1;
    await g.property(p, lot);
    assert.equal(p.cash, cash);
    assert.equal(p.free, 1);
    assert(!g.support(p, r, 1));
    assert(!g.support(p, q, 101));
    assert(g.support(p, q, 80));
    assert(!g.support(p, q, 20));
    assert.equal(q.cash, cash + 80);
    assert.equal(p.cash, cash - 80);
    r.out = true;
    assert(!g.settle());
    s.out = true;
    assert(g.settle());
    assert.equal(g.winner.team, p.team);
    for (const [laps, limit, rate] of [
      [0, 120, 30],
      [1, 140, 30],
      [4, 200, 30],
      [5, 220, 32],
      [10, 320, 34],
    ]) {
      p.laps = laps;
      assert.equal(loanLimit(p), limit);
      assert.equal(loanRate(p), rate);
      assert.equal(repayment(p, 100), 100 + rate);
    }
  }
  for (count of [4, 5, 6]) {
    map = 0;
    resetSeats();
    const g = (match = new Match());
    g.turn = 0;
    const [p, q] = g.players;
    const [plot, other] = g.lines[0];
    g.acquire(p, plot, 0);
    g.acquire(p, other, 0);
    p.cash = 0;
    let sale = false;
    g.ask = async (player, title, opts, bot, form) => {
      if (form?.type === "sale") {
        sale = true;
        return "bank";
      }
      return opts[0][1];
    };
    await g.property(p, plot);
    assert.equal(sale, count === 6);
    assert.equal(plot.level, count === 6 ? 1 : 0);
    const liquid = p.cash + g.fixedAssets(p);
    await g.pay(p, liquid + 1, cardNames.pay, q);
    assert(p.out);
    assert.equal(p.cash, 0);
    assert.equal(q.cash, cash + liquid);
    assert(g.notice.text().includes(money(liquid)));
  }
  for (count of [4, 5, 6]) {
    for (map of [0, 1, 2, 3]) {
      resetSeats();
      const g = (match = new Match()),
        [p, q] = g.players;
      const [a, b] = g.lines[0];
      assert.equal(g.stock.escape, count === 6 ? 8 : 3);
      assert.equal(g.stock.shield, count === 6 ? 5 : 2);
      assert(!availableCards(g, p).includes("shield"));
      g.acquire(p, a, 0);
      g.acquire(p, b, 0);
      g.ask = async (player, title, opts) =>
        opts.find(([, lot]) => lot === b)[1];
      const notices = [];
      g.paint = () => {
        if (g.bulletin) notices.push(g.bulletin);
      };
      await applyCard(g, p, "shield");
      assert(b.guarded && !a.guarded);
      await applyCard(g, q, "quake");
      assert.equal(b.owner, p);
      assert(!b.guarded);
      await applyCard(g, q, "quake");
      assert.equal(b.owner, null);
      assert.equal(notices.length, 3);
      for (const [i, notice] of notices.entries()) {
        assert.equal(notice.kind, "chance");
        assert(notice.lines[0]().includes(b.name()));
        assert(
          notice.lines[0]().includes(
            i === 2 ? cardNames.quake() : cardNames.shield(),
          ),
        );
      }
      const stock = { lottery: 2, speed: 1 };
      g.stock = stock;
      assert.deepEqual(Array.from({ length: 3 }, () => takeCard(g, q)).sort(), [
        "lottery",
        "lottery",
        "speed",
      ]);
      assert.equal(takeCard(g, q), null);
      await drawCard(g, q);
      assert(g.logs[0]().includes(t("No Chance", "Không còn phiếu")));
    }
  }
  {
    count = 4;
    map = 0;
    resetSeats();
    const g = (match = new Match());
    g.turn = 0;
    const p = g.active;
    let good = 0;
    for (let i = 0; i < 6000; i++) {
      g.stock = { speed: 1, free: 4 };
      if (takeCard(g, p) === "free") good++;
    }
    assert(Math.abs(good - 3000) < 150);
    const ask = g.ask(p, p.name, [[p.name, "roll"]]);
    g.checkRollClock(g.deadline - 1);
    assert(!p.afk);
    g.checkRollClock(g.deadline);
    assert.equal(await ask, "roll");
    assert(p.afk);
    const plot = g.lines[0][0];
    p.cash = plot.price;
    await g.property(p, plot);
    assert.equal(plot.owner, p);
    await g.pay(p, 1, cardNames.tax);
    assert.equal(plot.owner, null);
    assert.equal(p.cash, plot.price - 1);
    g.resume();
    assert(!p.afk);
  }
  {
    count = 4;
    map = 0;
    teamSize = 1;
    resetSeats();
    const g = (match = new Match());
    g.turn = 0;
    const [p, q] = g.players;
    p.bot = false;
    p.afk = true;
    const [a, b] = g.lines[0];
    a.owner = b.owner = q;
    const pick = applyCard(g, p, "power");
    assert(g.question.chance);
    assert(g.deadline - Date.now() <= 15000 && g.deadline > Date.now() + 14500);
    g.checkRollClock(g.deadline - 1);
    assert(!a.off && !b.off);
    g.answer(1);
    await pick;
    assert.equal(b.off, g.round + 3);
    assert(!a.off);
    assert.equal(g.deadline, null);
    const timeout = applyCard(g, p, "power");
    g.checkRollClock(g.deadline);
    await timeout;
    assert.equal(a.off, g.round + 3);
    for (const k of Object.keys(cardNames))
      for (vi of [true, false]) assert(cardEffects[k]().length > 0);
    for (count of [4, 5, 6]) {
      resetSeats();
      const game = (match = new Match()),
        who = game.active;
      who.bot = true;
      who.pos = game.tiles.find((c) => c.next === 0).i;
      const predicted = game.predict(who, 2);
      assert.equal(who.laps, 0);
      await game.move(who, 2);
      assert.equal(who.pos, predicted);
      const back = game.predict(who, -2);
      await game.move(who, -2);
      assert.equal(who.pos, back);
      if (count === 6) {
        const fork = game.tiles.find((c) => c.fork != null);
        who.pos = fork.i;
        assert.equal(game.predict(who, 1), null);
        who.junctions[fork.i] = { lap: who.laps - 1, across: false };
        assert.equal(game.predict(who, 1), fork.fork);
      }
    }
  }
  // A normal visit pays rent, then offers the whole building independently
  // of the event, festival and group multipliers used to compute rent.
  for (count of [4, 5, 6]) {
    for (map of [0, 1, 2, 3]) {
      resetSeats();
      const m = (match = new Match()),
        [buyer, seller] = m.players;
      const city = m.lines[0][0];
      m.acquire(seller, city, 0);
      city.level = 2;
      city.festival = true;
      buyer.pos = city.i;
      const price = Math.ceil((city.price * 2 * 18) / 10);
      const fee = m.rent(city);
      m.ask = async () => false;
      await m.land(buyer);
      assert.equal(buyer.cash, cash - fee);
      assert.equal(city.owner, seller);
      m.ask = async (p, title, opts) => {
        assert.equal(p, buyer);
        assert(title().includes(city.name()));
        assert(opts[0][0]().includes(money(price)));
        return opts[0][1];
      };
      city.guarded = true;
      await m.land(buyer);
      assert.equal(city.owner, seller);
      assert(!city.guarded);
      await m.land(buyer);
      assert.equal(buyer.cash, cash - 3 * fee - price);
      assert.equal(seller.cash, cash + 3 * fee + price);
      assert.equal(city.owner, buyer);
      assert.equal(city.level, 2);
      assert.equal(m.taxDue(buyer), Math.ceil((city.price * 2) / 10));
      const beach = m.tiles.find((c) => c.type === "resort");
      m.acquire(seller, beach, 0);
      m.ask = () => assert.fail("No buyout expected");
      await m.property(buyer, beach);
      assert.equal(beach.owner, seller);
      const before = seller.cash;
      seller.team = buyer.team;
      await m.property(seller, city);
      assert.equal(seller.cash, before);
      assert.equal(city.owner, buyer);
      assert.equal(m.stock.scam, count === 4 ? 2 : 3);
      assert(adverse.has("scam"));
      buyer.cash = 1001;
      if (map === 1) {
        await applyCard(m, buyer, "theft");
        assert.equal(buyer.cash, 900);
      }
      const prior = buyer.cash;
      await applyCard(m, buyer, "scam");
      assert.equal(
        buyer.cash,
        prior - Math.ceil(((prior + city.price * 2) * 15) / 100),
      );
      assert(m.logs[0]().includes(cardNames.scam()));
    }
  }
  {
    count = 4;
    map = 0;
    resetSeats();
    const m = (match = new Match()),
      [p, q] = m.players;
    const [a, b] = m.lines[0];
    for (const c of [a, b]) {
      m.acquire(q, c, 0);
      c.level = 2;
    }
    const events = [];
    m.paint = () => {
      if (m.impact)
        events.push([m.impact.kind, m.impact.tiles, a.level, b.level, a.off]);
      if (m.bulletin?.kind === "event") {
        assert(m.bulletin.title() === eventName());
        const line = m.bulletin.lines[0]();
        assert(
          line.includes(q.name()) &&
            line.includes(a.name()) &&
            line.includes("+1×"),
        );
        events.push("event");
      }
    };
    m.ask = async () => a;
    await m.hostEvent(q);
    await attack(m, [a, b], "fire");
    assert.equal(a.level, 1);
    assert.equal(b.level, 1);
    await applyCard(m, p, "power");
    assert.equal(a.off, 4);
    for (m.round = 1; m.round <= 3; m.round++) assert.equal(m.rent(a), 0);
    assert(m.rent(a) > 0);
    await applyCard(m, p, "quake");
    assert.equal(a.owner, null);
    assert.equal(m.event, null);
    assert.equal(m.impact, null);
    assert.deepEqual(events, [
      "event",
      ["fire", [a.i, b.i], 2, 2, 0],
      ["power", [a.i], 1, 1, 0],
      ["quake", [a.i], 1, 1, 4],
    ]);
  }
  // A cut-down table still follows seat order. The host is AFK.
  for (const [capacity, size] of [
    [4, 2],
    [5, 1],
    [6, 2],
    [6, 3],
  ]) {
    count = capacity;
    resetSeats();
    teamSize = size;
    seats[1].empty = true;
    const g = (match = new Match());
    g.players.find((p) => !p.key).afk = true;
    g.paint = () => {
      if (g.question?.chance) g.checkRollClock(g.deadline);
    };
    const open = g.first;
    const played = [];
    const turn = g.takeTurn.bind(g);
    g.takeTurn = async (p) => {
      if (g.round === 1) played.push(p.i);
      if (g.round > 12) g.end = 0;
      await turn(p);
    };
    await g.run();
    assert.deepEqual(
      played,
      g.players.map((_, j) => g.players[(open + j) % g.players.length].i),
    );
    assert(g.done);
    assert(g.players.every((p) => p.cash >= 0 && Number.isFinite(p.cash)));
  }
  // Element powers, targeted rent and recharging are tied to ownership.
  map = 2;
  count = 4;
  teamSize = 1;
  resetSeats();
  {
    const g = (match = new Match());
    g.turn = 0;
    const [a, b] = g.players;
    const [earth, wind, fire, water] = g.tiles
      .filter((c) => c.type === "resort")
      .sort((c, d) => c.stone - d.stone);
    const cities = g.tiles.filter((c) => c.type === "city").slice(0, 4);
    cities.forEach((c) => g.acquire(b, c, 0));
    g.event = cities[0];
    g.mult = 2;
    cities[0].festival = true;
    assert.equal(g.rentFactor(cities[0]), 4.5);
    g.acquire(a, earth, 0);
    g.acquire(b, fire, 0);
    g.acquire(a, water, 0);
    let picks = 0;
    g.ask = async (p, title, opts, bot, form) => {
      assert.equal(form.type, "element");
      assert.equal(form.limit, p === a ? 3 : 2);
      assert(form.lots.every((c) => c.owner === b && c.type === "city"));
      const begin = picks++ < 2 ? 0 : 1;
      form.selected = new Set(form.lots.slice(begin, begin + form.limit));
      return "apply";
    };
    await g.chooseSites(a, 0);
    assert.equal(g.rentFactor(cities[0]), 4);
    await g.chooseSites(b, 2);
    assert.equal(g.rentFactor(cities[0]), 4.5);
    for (let i = 0; i < 2; i++) {
      await g.property(a, earth);
      await g.property(b, fire);
      assert.equal(picks, i ? 4 : 2);
    }
    assert.deepEqual(
      a.earth,
      cities.slice(1).map((c) => c.i),
    );
    assert.deepEqual(
      b.fire,
      cities.slice(1, 3).map((c) => c.i),
    );
    g.clear(earth);
    assert.equal(g.rentFactor(cities[1]), cities[1].festival ? 3 : 2.5);
    assert.deepEqual(a.earth, []);
    g.acquire(a, earth, 0);
    await g.chooseSites(a, 0);
    assert.equal(picks, 5);
    g.transfer(cities[1], a);
    assert(!b.fire.includes(cities[1].i) && !a.earth.includes(cities[1].i));
    assert(g.blocked(cities[1]));
    await g.property(a, water);
    assert.equal(a.shield, 0);
    await g.property(a, water);
    assert.equal(a.shield, 1);
    await attack(g, water, "quake");
    await g.buyout(b, water);
    assert.equal(water.owner, a);
    assert.equal(a.shield, 1);
    g.clear(water);
    assert.equal(a.shield, 0);
    g.clear(earth);
    g.acquire(a, wind, 0);
    a.bot = false;
    a.afk = false;
    let rolled = false;
    g.ask = async (p, title, choices) => {
      assert(!rolled);
      assert.deepEqual(
        choices.map((c) => c[1]),
        ["roll", "windDown", "windUp"],
      );
      return "windDown";
    };
    g.toss = async (size, doubles, offset) => {
      assert.equal(offset, -1);
      rolled = true;
      g.dice = [2, 3];
      return 5 + offset;
    };
    g.land = async () => {};
    await g.takeTurn(a);
    assert.equal(a.pos, 4);
    g.clear(wind);
    assert.equal(g.rollOptions(a).length, 1);
  }
  // Only ownership changes count. All board sizes use the same targets as settlement.
  vi = true;
  for (count of [4, 5, 6]) {
    resetSeats();
    for (map of [0, 1, 2, 3]) {
      const g = (match = new Match()),
        [p, q] = g.players;
      g.wins = { triple: false, line: true, resort: map !== 2 };
      const goal = winTargets();
      for (const [i, c] of g.lines[0].entries()) {
        const notes = g.acquire(p, c, 0).map((f) => f());
        const line = notes.find((text) => text.includes("Cạnh 1 ·"));
        assert.equal(!!line, (i + 1) * 2 > g.lines[0].length);
        if (line) assert(line.includes(i + 1 + "/" + g.lines[0].length));
        assert.deepEqual(g.transfer(c, p), []);
      }
      assert.equal(g.completedLines(p), 1);
      assert.equal(g.monopoly(p), count === 6 ? undefined : "line");
      const stations = g.tiles
        .filter((c) => c.type === "resort")
        .slice(0, goal.resort);
      for (const [i, c] of stations.entries()) {
        const notes = g.acquire(q, c, 0).map((f) => f());
        if (map === 2) assert.deepEqual(notes, []);
        else {
          assert.equal(notes.length, 1);
          assert(notes[0].includes(i + 1 + "/" + goal.resort + " resort"));
          assert.equal(
            notes[0].includes("Còn 1 resort"),
            i === goal.resort - 2,
          );
        }
      }
      const sets = (match = new Match()),
        buyer = sets.players[0];
      sets.wins = { triple: true };
      let groups = 0;
      for (const group of sets.groups.slice(0, goal.triple)) {
        for (const c of group.slice(0, -1))
          assert.deepEqual(sets.acquire(buyer, c, 0), []);
        const last = group.at(-1);
        const [note] = sets.acquire(buyer, last, 0);
        assert(note().includes(++groups + "/" + goal.triple + " bộ độc quyền"));
        assert.equal(note().includes("Còn 1 bộ"), groups === goal.triple - 1);
        sets.clear(last);
        assert.equal(sets.acquire(buyer, last, 0)[0](), note());
      }
      assert.equal(sets.monopoly(buyer), "triple");
      sets.wins = {};
      const resort = sets.tiles.find((c) => c.type === "resort");
      assert.deepEqual(sets.acquire(buyer, resort, 0), []);
    }
  }
  map = 0;
  count = 4;
  resetSeats();
  {
    const g = (match = new Match()),
      [p, q] = g.players;
    const notes = [];
    g.paint = () => {
      if (g.bulletin) notes.push(g.bulletin);
    };
    g.ask = async (_, title, choices) => choices[0][1];
    const [a, b, c] = g.lines[0];
    for (const tile of [a, b, c]) await g.property(p, tile);
    assert.equal(notes.length, 1);
    assert.equal(notes[0].kind, "monopoly");
    assert(notes[0].lines[0]().includes("1/3"));
    await g.property(p, c);
    assert.equal(notes.length, 1);
    g.transfer(c, q);
    g.ask = async () => true;
    await g.buyout(p, c);
    assert.equal(notes.at(-1).kind, "monopoly");
    assert.equal(notes.length, 2);
    g.transfer(c, q);
    g.ask = async () => c;
    await applyCard(g, p, "buy");
    assert.equal(notes.at(-1).kind, "chance");
    assert(notes.at(-1).lines.some((f) => f().includes("1/3")));
    g.transfer(c, q);
    g.ask = async (player) => (player === p ? 20 : 0);
    await g.auction(c);
    assert.equal(notes.at(-1).kind, "auction");
    assert(notes.at(-1).lines.some((f) => f().includes("1/3")));
    assert(!g.bulletin);
  }
  map = 2;
  {
    const g = (match = new Match()),
      [p, q] = g.players;
    const seen = [];
    g.paint = () => {
      if (g.impact) seen.push(g.impact);
    };
    g.ask = async () => q;
    p.pos = 28;
    p.trail = [27];
    g.tiles[p.pos].trap = true;
    const moneyBefore = p.cash;
    await g.land(p);
    assert.equal(seen[0].kind, "portal");
    assert.deepEqual(seen[0].tiles, [28, g.jailIndex]);
    assert.equal(p.pos, g.jailIndex);
    assert(p.detained && !g.tiles[28].trap && !g.impact);
    assert.deepEqual(p.trail, []);
    assert.equal(p.cash, moneyBefore);
    assert.equal(p.laps, 0);
    q.pos = 3;
    const tile = g.tiles[3];
    g.acquire(q, tile, 0);
    tile.trap = tile.guarded = true;
    g.ask = async () => null;
    await g.land(q);
    assert(!tile.trap && !tile.guarded && !q.detained);
    assert.equal(seen.length, 1);
    tile.trap = true;
    q.escape = 1;
    await g.land(q);
    assert(!q.detained && !q.escape && q.pos === g.jailIndex);
    assert.equal(seen.length, 2);
    g.ask = async () => q;
    await applyCard(g, p, "freeze");
    assert.equal(seen[2].kind, "freeze");
    assert.equal(seen[2].player, q.i);
    assert.deepEqual(seen[2].tiles, [q.pos]);
    assert(!g.impact && q.skip === 1 && q.frozen === 1 && !p.frozen);
    await g.takeTurn(q);
    assert(!q.frozen && !q.skip);
  }
  console.log(num, "card scenarios and 100 simulated matches passed");
}
