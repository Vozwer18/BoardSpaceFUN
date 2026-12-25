const { randomInt, randomUUID } = require("node:crypto");
const { rank, combo, beats, hint } = require("./sam-rules.js");

function white(hand) {
  const counts = Array(13).fill(0);
  for (const c of hand) counts[rank(c)]++;
  if (counts[12] === 4) return "twos";
  if (counts.every((n) => n % 2 === 0)) return "pairs";
  if (counts.filter((n) => n >= 3).length === 3) return "triples";
  if (hand.every((c) => c % 4 < 2 === hand[0] % 4 < 2)) return "color";
  if (combo(hand)) return "straight";
  return null;
}
// Compare complete deals, never favoring a specific seat.
function strength(hand) {
  const counts = Array(13).fill(0);
  for (const c of hand) counts[rank(c)]++;
  return counts.reduce(
    (score, n, i) =>
      score +
      (n ? n * i + (n - 1) * 5 + (counts[i - 1] && counts[i - 2] ? 4 : 0) : 0),
    0,
  );
}
function deal(count, rng = randomInt) {
  // Draw this gate exactly once per table, then condition the shuffle on it.
  const target = rng(200) === 0 ? 1 : 0;
  let best,
    spread = Infinity,
    samples = 0;
  for (;;) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) {
      const j = rng(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const hands = Array.from({ length: count }, (_, i) =>
      deck.slice(10 * i, 10 * i + 10).sort((a, b) => a - b),
    );
    const types = hands.map(white);
    if (types.filter(Boolean).length !== target) continue;
    if (target) return { hands, types };
    const scores = hands.map(strength);
    const gap = Math.max(...scores) - Math.min(...scores);
    if (gap < spread) {
      best = { hands, types };
      spread = gap;
    }
    if (++samples === 3) return best;
  }
}
function penalty(cards) {
  return cards.length === 10
    ? 15
    : cards.reduce((sum, c) => sum + (rank(c) === 12 ? 5 : 1), 0);
}

// Cap each payer at their opening wallet. Largest remainders allocate whole
// coins deterministically, including when cuts and final penalties overlap.
function distribute(transfers, players, balances, stake) {
  for (const p of players) p.delta = 0;
  for (const p of players) {
    const claims = transfers.filter((v) => v.from === p.i);
    const units = claims.reduce((s, v) => s + v.multiple, 0);
    const budget = Math.min(units * stake, balances.get(p.i) ?? Infinity);
    let left = budget;
    for (const v of claims) {
      v.amount = Math.floor((budget * v.multiple) / units);
      left -= v.amount;
    }
    claims.sort(
      (a, b) =>
        ((budget * b.multiple) % units) - ((budget * a.multiple) % units),
    );
    for (let j = 0; j < left; j++) claims[j].amount++;
    p.delta -= budget;
    for (const v of claims) players.find((q) => q.i === v.to).delta += v.amount;
  }
}
function createSam(
  settings,
  seats,
  send,
  settle,
  draw = deal,
  { first, onDone } = {},
) {
  const id = randomUUID(),
    indices = seats.flatMap((p, i) => (p ? [i] : []));
  const { hands, types } = draw(indices.length);
  const members = indices.map((i) => seats[i]);
  const balances = new Map(
    indices.map((i) => [
      i,
      settings.practice || seats[i].bot ? Infinity : seats[i].balance,
    ]),
  );
  const players = indices.map((i, k) => ({
    i,
    name: members[k].name,
    pic: members[k].pic,
    hand: hands[k],
    delta: 0,
  }));
  const transfers = [],
    passed = new Set(),
    declined = new Set();
  let phase = "declare",
    serial = 0,
    turn = indices.includes(first) ? first : indices[randomInt(indices.length)],
    caller = null,
    pile = [],
    history = [],
    leader = null,
    chain = 0,
    result = null,
    timer,
    deadline,
    stopped = false;
  function snapshot(i) {
    return {
      type: "sam",
      id,
      serial,
      phase,
      turn,
      caller,
      pile,
      history,
      leader,
      chain,
      result,
      transfers,
      passed: [...passed],
      declined: [...declined],
      remaining: Math.max(0, deadline - Date.now()) || 0,
      players: players.map((p) => ({
        i: p.i,
        name: p.name,
        pic: p.pic,
        delta: p.delta,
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
    distribute(transfers, players, balances, settings.stake);
  }
  function finish(winner, reason, pattern) {
    clearTimeout(timer);
    if (reason === "caught")
      pay(caller, winner, 20 * (players.length - 1), reason);
    else
      for (const p of players)
        if (p.i !== winner)
          pay(
            p.i,
            winner,
            reason === "out" ? penalty(p.hand) : 20,
            reason === "out" && p.hand.length === 10 ? "burn" : reason,
          );
    result = { winner, reason, pattern };
    phase = "saving";
    serial++;
    broadcast();
    const summary = {
      id,
      stake: settings.stake,
      result,
      caller,
      transfers,
      players: players.map(({ i, delta }, k) => ({
        i,
        delta,
        id: members[k].playerId,
      })),
    };
    async function save() {
      try {
        if (!settings.practice) await settle(summary);
      } catch (e) {
        console.error("Sam settlement", id, e.code);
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
    clearTimeout(timer);
    serial++;
    const declare = phase === "declare";
    const ms = declare ? 10000 : seats[turn]?.bot ? 1050 : 15000;
    deadline = Date.now() + ms;
    timer = setTimeout(() => {
      if (declare) {
        phase = "play";
        schedule();
        return;
      }
      const hand = players.find((p) => p.i === turn).hand;
      const cards = hint(hand, pile);
      answer(turn, { id, serial, action: cards ? "play" : "pass", cards });
    }, ms);
    broadcast();
  }
  function answer(i, msg) {
    if (stopped || msg.id !== id || !indices.includes(i)) return false;
    const { action, cards } = msg;
    if (phase === "declare") {
      if (declined.has(i) || !["declare", "skip"].includes(action))
        return false;
      if (action === "declare") turn = caller = i;
      else declined.add(i);
      if (caller !== null || declined.size === players.length) {
        phase = "play";
        schedule();
      } else broadcast();
      return true;
    }
    if (phase !== "play" || i !== turn || msg.serial !== serial) return false;
    const p = players.find((p) => p.i === i);
    if (action === "pass" && pile.length) passed.add(i);
    else if (
      action === "play" &&
      beats(cards, pile) &&
      cards.every((c) => p.hand.includes(c))
    ) {
      p.hand = p.hand.filter((c) => !cards.includes(c));

      if (
        caller === null &&
        cards.length === 4 &&
        combo(cards).kind === 4 &&
        pile.length &&
        (chain || pile.length === 1)
      ) {
        chain++;
        pay(leader, i, chain === 1 ? 8 : chain * 5, "cut");
      }
      if (pile.length) history = [pile, ...history.slice(0, 1)];
      pile = [...cards].sort((a, b) => a - b);
      if (combo(pile).kind === 0 && rank(pile.at(-1)) === 12) {
        const low = rank(pile.at(-2)) === 11 ? 2 : 1;
        pile = pile.slice(-low).concat(pile.slice(0, -low));
      }
      leader = i;
      if (caller !== null && caller !== i) {
        finish(i, "caught");
        return true;
      }
      if (!p.hand.length && caller === null) {
        finish(i, "out");
        return true;
      }
    } else return false;
    do {
      turn = indices[(indices.indexOf(turn) + 1) % indices.length];
    } while (passed.has(turn));
    if (turn === leader) {
      if (!players.find((q) => q.i === turn).hand.length) {
        finish(turn, "sam");
        return true;
      }
      pile = [];
      history = [];
      leader = null;
      passed.clear();
      chain = 0;
    }
    schedule();
    return true;
  }
  return {
    id,
    snapshot,
    answer,
    start() {
      const win = types.findIndex(Boolean);
      if (win >= 0) return finish(indices[win], "white", types[win]);
      for (const i of indices) if (seats[i].bot) declined.add(i);
      schedule();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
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
module.exports = { distribute, deal, white, penalty, createSam };
