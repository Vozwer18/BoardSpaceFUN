const { randomInt, randomUUID } = require("node:crypto");
const { distribute } = require("./card-settlement.cjs");
const {
  combo,
  ordered,
  power,
  white,
  hint,
  groups,
  canPlay,
} = require("./tienlen-rules.js");

function deal(count, firstHand, rng = randomInt) {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = rng(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  // With empty seats, condition the first deal on 3♠ being in play.
  const spade = deck.indexOf(0);
  if (firstHand && spade >= count * 13) {
    const j = rng(count * 13);
    [deck[j], deck[spade]] = [deck[spade], deck[j]];
  }
  return Array.from({ length: count }, (_, i) =>
    deck.slice(i * 13, i * 13 + 13).sort((a, b) => a - b),
  );
}

const price = { black: 2, red: 4, threePairs: 6, quad: 8, fourPairs: 10 };
const bombName = { 6: "threePairs", 4: "quad", 8: "fourPairs" };
const pig = (c) => (c % 4 < 2 ? "black" : "red");
function cutPrice(cards) {
  const kind = combo(cards).kind;
  return power(kind)
    ? price[bombName[kind]]
    : cards.reduce((n, c) => n + price[pig(c)], 0);
}

// Maximize disjoint penalties so a card cannot be counted in two different bombs.
function leftovers(hand) {
  const rows = groups(hand);
  const available = rows.slice(0, 12).map((r) => r.length);
  const memo = new Map();
  function best() {
    const key = available.join("");
    if (memo.has(key)) return memo.get(key);
    let result = { sum: 0, items: [] };
    function take(i, length, n, name) {
      for (let j = i; j < i + length; j++) available[j] -= n;
      const next = best();
      if (price[name] + next.sum > result.sum)
        result = { sum: price[name] + next.sum, items: [name, ...next.items] };
      for (let j = i; j < i + length; j++) available[j] += n;
    }
    for (let i = 0; i < 12; i++) {
      if (available[i] === 4) take(i, 1, 4, "quad");
      if (available[i] >= 2 && available[i + 1] >= 2 && available[i + 2] >= 2) {
        take(i, 3, 2, "threePairs");
        if (available[i + 3] >= 2) take(i, 4, 2, "fourPairs");
      }
    }
    memo.set(key, result);
    return result;
  }
  return [...rows[12].map(pig), ...best().items];
}

function createTienLen(
  settings,
  seats,
  send,
  settle,
  draw = deal,
  { first, firstHand = !(first >= 0), onDone, room } = {},
) {
  const id = randomUUID();
  const indices = seats.flatMap((s, i) => (s ? [i] : []));
  const hands = draw(indices.length, firstHand);
  const players = indices.map((i, k) => ({
    i,
    name: seats[i].name,
    pic: seats[i].pic,
    hand: hands[k],
    delta: 0,
  }));
  const balances = new Map(
    indices.map((i) => [
      i,
      settings.practice || seats[i].bot ? Infinity : seats[i].balance,
    ]),
  );
  const player = (i) => players.find((p) => p.i === i);
  const next = (i) => indices[(indices.indexOf(i) + 1) % indices.length];
  const starter = firstHand
    ? players.find((p) => p.hand.includes(0)).i
    : indices.includes(first)
      ? first
      : indices[0];
  const passed = new Set(),
    transfers = [];
  let turn = starter,
    phase = "play",
    serial = 0,
    opening = firstHand,
    pile = [],
    history = [],
    leader = null,
    chain = 0,
    cut = null;
  let timer,
    interruptTimer,
    deadline = 0,
    stopped = false,
    result = null;
  function snapshot(i) {
    return {
      type: "tienlen",
      id,
      serial,
      turn,
      phase,
      pile,
      history,
      leader,
      opening,
      chain,
      cut,
      caller: null,
      passed: [...passed],
      transfers,
      result,
      remaining: Math.max(0, deadline - Date.now()),
      players: players.map((p) => ({
        ...p,
        count: p.hand.length,
        hand: p.i === i || phase === "done" ? p.hand : undefined,
      })),
    };
  }
  function broadcast() {
    seats.forEach((p, i) => {
      if (p && !p.bot) send(i, snapshot(i));
    });
  }
  function pay(from, to, multiple, why) {
    transfers.push({ from, to, multiple, why });
  }
  function settleCut() {
    if (!cut) return;
    pay(cut.from, cut.to, cut.multiple, "cut");
    cut = null;
    chain = 0;
    distribute(transfers, players, balances, settings.stake);
  }
  function cancel() {
    clearTimeout(timer);
    clearTimeout(interruptTimer);
  }
  function finish(winner, pattern = null) {
    cancel();
    settleCut();
    const dutBa =
      !pattern && settings.dutBa && pile.length === 1 && pile[0] === 0;
    for (const p of players) {
      if (p.i === winner) continue;
      if (pattern) pay(p.i, winner, 13 * 3, "white");
      else {
        const cong = p.hand.length === 13;
        const units = p.hand.length * (cong ? 2 : 1);
        pay(p.i, winner, units, cong ? "cong" : "out");
        for (const why of leftovers(p.hand)) pay(p.i, winner, price[why], why);
        if (dutBa) pay(p.i, winner, units, "dutBa");
      }
    }
    distribute(transfers, players, balances, settings.stake);
    result = {
      winner,
      pattern,
      reason: pattern ? "white" : dutBa ? "dutBa" : "out",
    };
    phase = "saving";
    serial++;
    broadcast();
    const receipt = {
      id,
      game: "tienlen",
      roomId: room?.id,
      stake: settings.stake,
      dutBa: settings.dutBa,
      firstHand,
      starter,
      transfers,
      result,
      players: players.map(({ i, delta, hand }) => ({
        i,
        id: seats[i].playerId,
        delta,
        left: hand.length,
      })),
    };
    async function save() {
      try {
        if (!settings.practice) await settle(receipt);
      } catch (error) {
        console.error("Tien Len settlement", id, error.code);
        if (!stopped) timer = setTimeout(save, 3000);
        return;
      }
      if (stopped) return;
      phase = "done";
      broadcast();
      onDone?.(result);
    }
    save();
  }
  function schedule() {
    cancel();
    const version = ++serial;
    const ms = seats[turn].bot ? 1100 : 15000;
    deadline = Date.now() + ms;
    timer = setTimeout(() => {
      const cards = hint(player(turn).hand, pile, opening);
      answer(turn, {
        id,
        serial: version,
        action: cards ? "play" : "pass",
        cards,
      });
    }, ms);
    // A bot holding four consecutive pairs may interrupt even after passing.
    if (pile.length) {
      for (const p of players) {
        if (p.i === turn || p.i === leader || !seats[p.i].bot) continue;
        const cards = hint(p.hand, pile, false, true);
        if (!cards) continue;
        interruptTimer = setTimeout(
          () => answer(p.i, { id, serial: version, action: "play", cards }),
          850,
        );
        break;
      }
    }
    broadcast();
  }
  function answer(i, msg) {
    if (
      stopped ||
      phase !== "play" ||
      msg.id !== id ||
      msg.serial !== serial ||
      !indices.includes(i)
    )
      return false;
    const { action, cards } = msg;
    const p = player(i);
    if (action === "pass" && turn === i && pile.length) passed.add(i);
    else if (
      action === "play" &&
      leader !== i &&
      canPlay(cards, pile, opening, i !== turn) &&
      cards.every((c) => p.hand.includes(c))
    ) {
      if (pile.length && power(combo(cards).kind)) {
        // Only the last victim owes the accumulated chain. No intermediate debits.
        cut = {
          from: leader,
          to: i,
          multiple: (cut?.multiple || 0) + cutPrice(pile),
        };
        chain++;
      }
      if (pile.length) history = [pile, ...history.slice(0, 1)];
      pile = ordered(cards);
      p.hand = p.hand.filter((c) => !cards.includes(c));
      leader = i;
      opening = false;
      passed.delete(i);
      if (!p.hand.length) {
        finish(i);
        return true;
      }
    } else return false;
    turn = next(i);
    while (passed.has(turn)) turn = next(turn);
    if (turn === leader) {
      settleCut();
      passed.clear();
      pile = [];
      history = [];
      leader = null;
    }
    schedule();
    return true;
  }
  return {
    id,
    snapshot,
    answer,
    start() {
      let i = starter;
      do {
        const pattern = white(player(i).hand, firstHand);
        if (pattern) return finish(i, pattern);
        i = next(i);
      } while (i !== starter);
      schedule();
    },
    stop() {
      stopped = true;
      cancel();
    },
    replace(i) {
      if (phase === "play" && turn === i) schedule();
    },
    resume() {},
    get done() {
      return phase === "done";
    },
  };
}
module.exports = { createTienLen, deal, cutPrice, leftovers };
