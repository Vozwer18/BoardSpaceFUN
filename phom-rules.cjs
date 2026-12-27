// Card IDs are rank-major. Suits are hearts, diamonds, clubs and spades.
function card(id) {
  if (!Number.isInteger(id) || id < 0 || id > 51)
    throw RangeError("Invalid card");
  return { id, rank: 1 + Math.floor(id / 4), suit: id % 4 };
}
const points = (cards) => cards.reduce((sum, c) => sum + c.rank, 0);
const ordered = (cards) => {
  const high = cards.some((c) => c.rank === 13);
  const value = (c) => (high && c.rank === 1 ? 14 : c.rank);
  return cards.slice().sort((a, b) => value(a) - value(b) || a.suit - b.suit);
};
function isValidPhom(cards) {
  if (cards.length < 3 || new Set(cards.map((c) => c.id)).size !== cards.length)
    return false;
  if (cards.every((c) => c.rank === cards[0].rank)) return cards.length <= 4;
  if (!cards.every((c) => c.suit === cards[0].suit)) return false;
  const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
  if (ranks[0] === 1 && ranks.at(-1) === 13) {
    if (ranks[1] === 2) return false;
    ranks.push(ranks.shift() + 13);
  }
  return ranks.every((r, i) => !i || r === ranks[i - 1] + 1);
}
function isUKhan(hand) {
  return !hand.some((a, i) =>
    hand.slice(i + 1).some((b) => {
      const d = Math.abs(a.rank - b.rank);
      return (
        d === 0 ||
        (a.suit === b.suit &&
          (d <= 2 || (Math.min(a.rank, b.rank) === 1 && d >= 11)))
      );
    }),
  );
}
// Generate sets and every contiguous sub-run, including runs ending at a high ace.
function combinations(hand, eatenCards = []) {
  const index = new Map(hand.map((c, i) => [c.id, 1 << i]));
  if (index.size !== hand.length || eatenCards.some((c) => !index.has(c.id)))
    return [];
  const mask = (cards) => cards.reduce((n, c) => n | index.get(c.id), 0);
  const required = mask(eatenCards),
    candidates = new Map();
  const add = (cards) => {
    const bits = mask(cards);
    const taken = bits & required;
    // More than one set bit means two taken cards in this single meld.
    // Longer runs may still qualify as separate, disjoint sub-runs.
    if (taken & (taken - 1)) return;
    candidates.set(bits, cards);
  };
  for (const rank of new Set(hand.map((c) => c.rank))) {
    const set = hand.filter((c) => c.rank === rank);
    if (set.length >= 3) add(set);
    if (set.length === 4)
      for (const skip of set) add(set.filter((c) => c !== skip));
  }
  for (let suit = 0; suit < 4; suit++) {
    const run = hand
      .filter((c) => c.suit === suit)
      .sort((a, b) => a.rank - b.rank);
    if (run[0]?.rank === 1) run.push(run[0]);
    for (let i = 0; i < run.length - 2; i++)
      for (let j = i + 2; j < run.length; j++) {
        const group = run.slice(i, j + 1);
        if (!isValidPhom(group)) break;
        add(group);
      }
  }
  const list = [...candidates],
    plans = [];
  function visit(start, used, phoms) {
    if ((used & required) === required) {
      const remainingCards = hand.filter((c, i) => !(used & (1 << i)));
      plans.push({ phoms, remainingCards, points: points(remainingCards) });
    }
    for (let i = start; i < list.length; i++) {
      const [bits, group] = list[i];
      if (!(bits & used)) visit(i + 1, used | bits, [...phoms, group]);
    }
  }
  visit(0, 0, []);
  return plans.sort(
    (a, b) =>
      a.points - b.points ||
      a.remainingCards.length - b.remainingCards.length ||
      a.phoms.length - b.phoms.length,
  );
}
function findBestPhoms(hand, eatenCards = []) {
  return combinations(hand, eatenCards)[0] || null;
}
function checkU(hand, eatenCards = [], plans = combinations(hand, eatenCards)) {
  if (![9, 10].includes(hand.length)) return null;
  const plan = plans.find((p) => p.remainingCards.length <= hand.length - 9);
  if (!plan) return null;
  return {
    ...plan,
    reason: hand.length === 10 && !plan.remainingCards.length ? "tron" : "u",
  };
}
// Taken cards already laid stay in the history for settlement, not in the hand.
function pendingEaten(player) {
  return player.eatenCards.filter(
    (c) => !player.phoms?.some((group) => group.some((x) => x.id === c.id)),
  );
}
function canEat(player, last) {
  if (!last || last.sourcePlayerId === player.i) return false;
  return !!findBestPhoms(
    [...player.hand, last],
    [...pendingEaten(player), last],
  );
}
// Explore different targets and send orders. A sent card can unlock the next
// one, e.g. 7 then 8 on a 4-5-6 run. Keep the highest discard for last.
function sendCardsToPrevPhoms(hand, players) {
  const targets = players.flatMap((p) =>
    p.phoms.map((group, k) => ({ seat: p.i, k, group })),
  );
  const seen = new Set();
  let best;
  function visit(rest, moves) {
    const key = targets
      .map((t) => t.group.map((c) => c.id).join(","))
      .join("|");
    if (seen.has(key)) return;
    seen.add(key);
    const discard = rest.reduce(
      (a, c) => (!a || a.rank < c.rank ? c : a),
      null,
    );
    const score = points(rest) - (discard?.rank || 0);
    if (
      !best ||
      score < best.score ||
      (score === best.score && rest.length < best.rest.length)
    )
      best = { rest, moves, score, discard };
    for (const t of targets)
      for (const c of rest) {
        const prev = t.group;
        if (!isValidPhom([...prev, c])) continue;
        t.group = ordered([...prev, c]);
        visit(
          rest.filter((x) => x !== c),
          [...moves, { card: c, seat: t.seat, k: t.k }],
        );
        t.group = prev;
      }
  }
  visit(hand, []);
  return best;
}
function rankPlayers(players) {
  return players
    .slice()
    .sort(
      (a, b) =>
        Number(a.isMom) - Number(b.isMom) ||
        (a.isMom ? 0 : points(a.hand) - points(b.hand)) ||
        a.turnOrder - b.turnOrder,
    );
}
module.exports = {
  card,
  points,
  ordered,
  isValidPhom,
  isUKhan,
  combinations,
  findBestPhoms,
  checkU,
  canEat,
  pendingEaten,
  sendCardsToPrevPhoms,
  rankPlayers,
};
