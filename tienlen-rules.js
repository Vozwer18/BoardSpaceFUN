// IDs increase first by rank (3 ... A, 2), then by suit (♠ ♣ ♦ ♥).
// This file is shared by the authoritative engine and the browser hints.
const tienLenRules = (() => {
  const rank = (c) => Math.floor(c / 4);
  const order = (a, b) => a - b;
  function combo(cards) {
    if (
      !Array.isArray(cards) ||
      !cards.length ||
      cards.length > 13 ||
      !cards.every((c) => Number.isInteger(c) && c >= 0 && c < 52) ||
      new Set(cards).size !== cards.length
    )
      return null;
    const sorted = [...cards].sort(order);
    const high = sorted.at(-1),
      n = sorted.length,
      low = rank(sorted[0]);
    if (rank(high) === low) return { kind: n, high };
    if (n < 3) return null;
    if (rank(high) === 12) {
      // A and 2 can be low only in A-2-3... and 2-3-4... . The
      // comparison card is the last card of the run, not the 2.
      const lowCount = rank(sorted.at(-2)) === 11 ? 2 : 1;
      return sorted.slice(0, -lowCount).every((c, i) => rank(c) === i)
        ? { kind: 0, high: sorted.at(-1 - lowCount), lowCount }
        : null;
    }
    if (sorted.every((c, i) => rank(c) === low + i)) return { kind: 0, high };
    if (
      (n === 6 || n === 8) &&
      sorted.every((c, i) => rank(c) === low + Math.floor(i / 2))
    )
      return { kind: n, high };
    return null;
  }
  function ordered(cards) {
    const sorted = [...cards].sort(order);
    const low = combo(sorted)?.lowCount;
    return low ? sorted.slice(-low).concat(sorted.slice(0, -low)) : sorted;
  }
  const power = (kind) => ({ 6: 1, 4: 2, 8: 3 })[kind] || 0;
  function beats(cards, pile) {
    const a = combo(cards);
    if (!a) return false;
    if (!pile.length) return true;
    const b = combo(pile);
    if (!b) return false;
    if (a.kind === b.kind)
      return cards.length === pile.length && a.high > b.high;
    if (!power(a.kind)) return false;
    if (power(b.kind)) return power(a.kind) > power(b.kind);
    return (
      rank(b.high) === 12 && (b.kind === 1 || (b.kind === 2 && a.kind !== 6))
    );
  }
  function canPlay(cards, pile, opening = false, interrupt = false) {
    return (
      beats(cards, pile) &&
      (!opening || cards.includes(0)) &&
      (!interrupt || (pile.length > 0 && combo(cards).kind === 8))
    );
  }
  function groups(hand) {
    const byRank = Array.from({ length: 13 }, () => []);
    for (const c of [...hand].sort(order)) byRank[rank(c)].push(c);
    return byRank;
  }
  function white(hand, firstHand) {
    const rows = groups(hand);
    if (
      [0, 11, 12].some((start) =>
        Array.from({ length: 12 }, (_, j) => rows[(start + j) % 13]).every(
          (r) => r.length,
        ),
      )
    )
      return "dragon";
    if (rows[12].length === 4) return "twos";
    if (firstHand && rows[0].length === 4) return "threes";
    let run = 0,
      longest = 0;
    for (const row of rows.slice(0, 12)) {
      run = row.length >= 2 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    if (longest >= 6) return "sixRun";
    if (longest >= 5) return "fiveRun";
    if (rows.reduce((n, r) => n + Math.floor(r.length / 2), 0) >= 6)
      return "sixPairs";
    return null;
  }

  // For each possible top card only one choice of the lower suits is needed.
  function hint(hand, pile, opening = false, interrupt = false) {
    if (interrupt && (!pile.length || hand.length < 8)) return null;
    const rows = groups(hand);
    let best = null,
      score = Infinity;
    function consider(cards) {
      if (!canPlay(cards, pile, opening, interrupt)) return;
      const { kind, high } = combo(cards);
      // Keep bombs for later, prefer a long lead or the cheapest response.
      const value =
        cards.length === hand.length
          ? -10000
          : power(kind) * 1000 + high - (pile.length ? 0 : cards.length * 60);
      if (value < score) {
        best = cards;
        score = value;
      }
    }
    if (!interrupt && rows[12].length) {
      const low = [rows[12][0]];
      for (let i = 0; i <= 10 && rows[i].length; i++) {
        for (const c of rows[i]) {
          if (rows[11].length) consider([rows[11][0], ...low, c]);
          if (i >= 1) consider([...low, c]);
        }
        low.push(rows[i][0]);
      }
    }
    for (let start = 0; start < 13; start++) {
      const row = rows[start];
      if (!interrupt) {
        for (let n = 1; n <= row.length; n++)
          for (let top = n - 1; top < row.length; top++)
            consider([...row.slice(0, n - 1), row[top]]);
      }
      const run = [],
        pairs = [];
      for (let i = start; i < 12 && rows[i].length; i++) {
        if (!interrupt && run.length >= 2)
          for (const top of rows[i]) consider([...run, top]);
        run.push(rows[i][0]);
        if (pairs.length === (i - start) * 2 && rows[i].length >= 2) {
          if (pairs.length === 6 || (!interrupt && pairs.length === 4))
            for (const top of rows[i].slice(1))
              consider([...pairs, rows[i][0], top]);
          pairs.push(...rows[i].slice(0, 2));
        }
      }
    }
    return best;
  }
  return { rank, combo, ordered, power, beats, canPlay, white, hint, groups };
})();
if (typeof module !== "undefined") module.exports = tienLenRules;
