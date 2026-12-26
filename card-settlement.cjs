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
module.exports = { distribute };
