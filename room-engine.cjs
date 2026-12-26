// The browser and server use the same rule files. Each room gets its own
// globals and random draws. Only repository source is compiled, never messages.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { randomUUID, webcrypto } = require("node:crypto");
const { playerStats, currency, clean } = require("./game-data.js");
const rules = ["match.js", "routes.js", "cards.js"].map(
  (file) =>
    new vm.Script(fs.readFileSync(path.join(__dirname, file), "utf8"), {
      filename: file,
    }),
);
const api = new vm.Script("({Match,winOptions,stopped,loanLimit})");

function createMatch(settings, seats, emit, onError) {
  const { map, count, teamSize, minutes, bonus, festivalCount, cash } =
    settings;
  const env = {
    map,
    count,
    teamSize,
    minutes,
    bonus,
    festivalCount,
    cash,
    vi: false,
    crypto: webcrypto,
    performance,
    clearInterval,
    setInterval: (fn, ms) =>
      setInterval(() => {
        try {
          fn();
        } catch (e) {
          onError(e);
        }
      }, ms),
    setTimeout: (fn, ms) => {
      const timer = setTimeout(fn, ms);
      timer.unref();
      return timer;
    },
    db: {},
    match: null,
    money: (n) => currency(n, map),
    t: (en, vi) => (env.vi ? vi : en),
    sfx: {
      play(key, player) {
        if (key !== "loss") emit({ type: "effect", key, player });
      },
    },
    roster: () =>
      seats.flatMap((seat, i) =>
        seat
          ? [
              {
                ...playerStats(cash),
                i,
                key: i,
                bot: seat.bot,
                team: Math.floor(i / teamSize),
                id: seat.mascot,
                avatarId: seat.pic,
                name: () => clean(seat.name),
              },
            ]
          : [],
      ),
  };
  const context = vm.createContext(env, {
    codeGeneration: { strings: false, wasm: false },
  });
  rules.forEach((script) => script.runInContext(context));
  const { Match, winOptions, stopped, loanLimit } = api.runInContext(context);
  Object.assign(winOptions, settings.wins);
  const g = (env.match = new Match());
  const id = randomUUID();
  let pending,
    closed = false,
    serial = 0;
  function label(fn) {
    if (!fn) return null;
    try {
      env.vi = false;
      const en = fn();
      env.vi = true;
      return [en, fn()];
    } finally {
      env.vi = false;
    }
  }
  function prompt(q) {
    const f = q.form;
    const form = !f
      ? null
      : f.type === "bid"
        ? {
            type: f.type,
            lot: f.lot.i,
            high: f.high?.i,
            bid: f.bid,
            value: f.value,
          }
        : {
            type: f.type,
            lots: f.lots.map((c) => c.i),
            selected: Array.from(f.selected, (c) => c.i),
            due: f.due,
            limit: f.limit,
          };
    return {
      serial: q.serial,
      player: q.p.i,
      title: label(q.title),
      form,
      choices: q.choices.map(([text, value]) => [
        label(text),
        ["roll", "customBid", "cancel"].includes(value) ? value : null,
      ]),
      loan: g.loanAmount,
      aid: g.aid,
    };
  }
  function snapshot() {
    const now = Date.now(),
      q = g.question;
    return {
      type: "state",
      id,
      turn: g.turn,
      round: g.round,
      remaining: Math.max(0, g.end - now),
      deadline: q ? Math.max(0, q.until - now) : null,
      dice: g.dice,
      wind: g.wind || 0,
      rolling: !!g.rolling,
      hasRolled: g.hasRolled,
      rollTime: g.rollTime,
      destination: g.destination ?? null,
      drawing: g.drawing || null,
      impact: g.impact?.duration
        ? { ...g.impact, start: undefined, elapsed: now - g.impact.start }
        : g.impact || null,
      card: label(g.card),
      bulletin: g.bulletin
        ? {
            kind: g.bulletin.kind,
            title: label(g.bulletin.title),
            lines: g.bulletin.lines.map(label),
          }
        : null,
      event: g.event?.i,
      mult: g.mult,
      wins: g.wins,
      stock: g.stock,
      players: g.players.map(({ name, trail, recentTotals, ...stats }) => ({
        ...stats,
        name: name(),
      })),
      tiles: g.tiles.map((c) => ({
        owner: c.owner?.i,
        level: c.level,
        charge: c.charge || 0,
        off: c.off,
        guarded: !!c.guarded,
        festival: !!c.festival,
        cursedBy: c.cursedBy?.i,
        trap: !!c.trap,
        nextCurseLap: c.nextCurseLap,
      })),
      logs: g.logs.map((f) => [f.round, label(f)]),
      notice:
        g.notice?.until > now
          ? { text: label(g.notice.text), duration: g.notice.until - now }
          : null,
      question: q ? prompt(q) : null,
      result: g.done ? { reason: g.reason, winner: g.winner } : null,
    };
  }
  function flush() {
    pending = null;
    if (!closed) {
      try {
        emit(snapshot());
      } catch (e) {
        onError(e);
      }
    }
  }
  g.paint = () => {
    if (g.question && !g.question.serial) {
      const q = g.question;
      q.serial = ++serial;
      q.until = (q.p === g.active && g.deadline) || Date.now() + 30000;
    }
    // Combine synchronous board repaints into one consistent network update.
    if (!pending && !closed) pending = setImmediate(flush);
  };
  g.drawTokens = () => {
    const m = g.motion;
    if (m)
      emit({
        type: "hop",
        player: m.p.i,
        from: m.from.i,
        to: m.to.i,
        duration: m.duration,
      });
  };
  g.finish = (winner, reason = "time") => {
    if (g.done) return;
    g.done = true;
    g.reason = reason;
    g.rank(winner);
    g.winner = g.ranking[0].i;
    clearInterval(g.clock);
    g.cancel?.();
    g.question = null;
    g.paint();
  };
  g.tick = () => {
    const now = Date.now();
    if (g.done) return;
    if (now >= g.end) return g.finish();
    const q = g.question;
    if (!q || now < q.until) return;
    if (q.p === g.active && g.deadline) return g.checkRollClock(now);
    q.p.afk = true;
    const skip = q.choices.findIndex(
      ([, v]) => v === null || v === false || v === "cancel",
    );
    const index =
      q.form?.type === "bid" ? q.choices.length - 1 : skip >= 0 ? skip : q.bot;
    g.answer(q.choices[index] ? index : 0);
  };
  function answer(seat, action) {
    const q = g.question;
    const { index } = action;
    if (
      !q ||
      g.done ||
      q.p.i !== seat ||
      action.id !== id ||
      action.serial !== q.serial ||
      !Number.isInteger(index) ||
      !q.choices[index]
    )
      return false;
    if (Date.now() >= Math.min(g.end, q.until)) {
      g.tick();
      return false;
    }
    const value = q.choices[index][1],
      f = q.form;
    if (f?.type === "element" && value === "apply") {
      const ids = action.lots;
      if (!Array.isArray(ids) || ids.length !== f.limit) return false;
      const lots = f.lots.filter((c) => ids.includes(c.i));
      if (lots.length !== f.limit) return false;
      f.selected = new Set(lots);
    }
    if (f?.type === "sale" && value !== "cancel") {
      const ids = action.lots;
      if (!Array.isArray(ids) || !ids.length || ids.length > f.lots.length)
        return false;
      const lots = f.lots.filter((c) => ids.includes(c.i) && c.owner === q.p);
      if (lots.length !== ids.length) return false;
      f.selected = new Set(lots);
    }
    const money = action.amount;
    if (value === "customBid") {
      if (!Number.isSafeInteger(money) || money <= f.bid || money > q.p.cash)
        return false;
      f.input = String(money);
    }
    if (g.loanAmount && value === true) {
      if (!Number.isInteger(money) || money < 1 || money > loanLimit(q.p))
        return false;
      g.loanAmount = money;
    }
    if (g.aid && value) {
      if (
        !Number.isInteger(money) ||
        money < 1 ||
        money > Math.min(100, q.p.cash)
      )
        return false;
      g.aid = money;
    }
    g.answer(index);
    return true;
  }
  function resume(seat) {
    const p = g.players.find((p) => p.i === seat);
    if (p?.afk && !p.bot && !g.done) {
      p.afk = false;
      g.log(() => p.name() + env.t(" · Back in control", " · Đã trở lại"));
      g.paint();
    }
  }
  function replace(seat) {
    const p = g.players.find((p) => p.i === seat);
    if (!p || g.done) return;
    p.bot = true;
    if (g.question?.p === p) {
      g.question.until = 0;
      g.deadline = null;
      g.tick();
    }
    g.paint();
  }
  function stop() {
    closed = true;
    clearImmediate(pending);
    clearInterval(g.clock);
    g.done = true;
    g.cancel?.();
    env.match = null;
  }
  return {
    snapshot,
    answer,
    resume,
    replace,
    stop,
    get done() {
      return !!g.done;
    },
    start() {
      return g.run().catch((e) => {
        if (e !== stopped && !closed) onError(e);
      });
    },
  };
}
module.exports = { createMatch };
