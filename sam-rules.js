// Card IDs 0..51, in rank order from 3 through A to 2. Suits never break ties.
const samRules = (() => {
  const rank = (c) => Math.floor(c / 4);
  function combo(cards) {
    if (
      !Array.isArray(cards) ||
      !cards.length ||
      cards.length > 10 ||
      new Set(cards).size !== cards.length ||
      !cards.every((c) => Number.isInteger(c) && c >= 0 && c < 52)
    )
      return null;
    const r = cards.map(rank).sort((a, b) => a - b),
      n = r.length,
      high = r.at(-1);
    if (r[0] === high) return { kind: n, high };
    if (n < 3) return null;
    // With a 2, only A-2-3… and 2-3-4… are legal.
    if (high === 12) {
      const low = r.at(-2) === 11 ? 2 : 1;
      return r.slice(0, -low).every((v, i) => v === i)
        ? { kind: 0, high: n - low - 1 }
        : null;
    }
    if (!r.every((v, i) => v === r[0] + i)) return null;
    return { kind: 0, high };
  }
  function beats(cards, pile) {
    const a = combo(cards);
    if (!a) return false;
    if (!pile.length) return true;
    const b = combo(pile);
    return (
      (a.kind === 4 && b.kind === 1 && b.high === 12) ||
      (cards.length === pile.length && a.kind === b.kind && a.high > b.high)
    );
  }
  function hint(hand, pile) {
    const sorted = [...hand].sort((a, b) => a - b);
    let best = null;
    // At most 1023 subsets. Prefer long leads and the lowest possible response.
    for (let mask = 1; mask < 1 << sorted.length; mask++) {
      const cards = sorted.filter((c, i) => mask & (1 << i));
      if (!beats(cards, pile)) continue;
      if (
        !best ||
        cards.length > best.length ||
        (cards.length === best.length && combo(cards).high < combo(best).high)
      )
        best = cards;
    }
    return best;
  }
  return {
    rank,
    combo,
    beats,
    hint,
    minimum: (count, stake) => 20 * stake,
  };
})();
if (typeof module !== "undefined") module.exports = samRules;
