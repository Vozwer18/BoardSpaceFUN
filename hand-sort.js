// Local display order only. Work with card IDs, never mutate the dealt hand.
const handSort = (() => {
  const rules =
    typeof module === "undefined" ? samRules : require("./sam-rules.js");
  const byId = (a, b) => a - b;
  const rank = rules.rank;
  function near(a, b) {
    const gap = Math.abs(rank(a) - rank(b));
    return (
      gap === 0 ||
      (a % 4 === b % 4 &&
        (gap <= 2 || (Math.min(rank(a), rank(b)) === 0 && gap >= 11)))
    );
  }
  // Find non-overlapping groups. Sâm prefers cards in sets/runs, then
  // intact quads, then pairs. Phỏm uses the server's legal melds first.
  function groups(hand, melds = null, gameRules = rules) {
    const phom = melds !== null;
    const reserved = new Set(melds?.flat());
    const ids = hand.filter((c) => !reserved.has(c)).sort(byId);
    const end = (1 << ids.length) - 1;
    const options = ids.map(() => []);
    for (let mask = 1; mask <= end; mask++) {
      const cards = ids.filter((_, i) => mask & (1 << i));
      if (cards.length < 2) continue;
      const i = ids.indexOf(cards[0]);
      if (phom) {
        if (cards.length === 2 && near(...cards))
          options[i].push({
            mask,
            cards,
            score: 100 + (rank(cards[0]) === rank(cards[1]) ? 2 : 1),
          });
        continue;
      }
      const combo = gameRules.combo(cards);
      if (!combo) continue;
      if (combo.lowCount) cards.unshift(...cards.splice(-combo.lowCount));
      else if (combo.kind === 0 && rank(cards.at(-1)) === 12) {
        const low = rank(cards.at(-2)) === 11 ? 2 : 1;
        cards.unshift(...cards.splice(-low));
      }
      const score =
        cards.length === 2
          ? 10
          : cards.length * 1000 +
            (combo.kind === 4 || combo.kind >= 6 ? 100 : 0) -
            1;
      options[i].push({ mask, cards, score });
    }
    const memo = new Map([[0, { score: 0, sets: [], pairs: [], singles: [] }]]);
    function best(mask) {
      if (memo.has(mask)) return memo.get(mask);
      const i = 31 - Math.clz32(mask & -mask);
      const rest = best(mask ^ (1 << i));
      let plan = { ...rest, singles: [ids[i], ...rest.singles] };
      for (const op of options[i]) {
        if ((op.mask & mask) !== op.mask) continue;
        const next = best(mask ^ op.mask);
        const score = next.score + op.score;
        if (score <= plan.score) continue;
        const key = op.cards.length === 2 ? "pairs" : "sets";
        plan = { ...next, score, [key]: [op.cards, ...next[key]] };
      }
      memo.set(mask, plan);
      return plan;
    }
    const { sets, pairs, singles } = best(end);
    return [...(melds || sets), ...pairs, ...(singles.length ? [singles] : [])];
  }
  return { groups };
})();
if (typeof module !== "undefined") module.exports = handSort;
