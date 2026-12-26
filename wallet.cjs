// Platform wallet. The caller owns the transaction, including its game
// receipt or gift claim, so retrying a settled hand cannot pay twice.
async function changeCoins(db, playerId, delta) {
  if (!Number.isSafeInteger(delta)) throw new Error("Invalid coin amount");
  if (!delta) return;
  const [row] = await db.execute(
    "UPDATE wallets SET balance=CAST(balance AS SIGNED)+? WHERE player_id=? AND balance>=?",
    [delta, playerId, Math.max(0, -delta)],
  );
  if (!row.affectedRows) throw new Error("Wallet unavailable");
}

async function settlePlayers(db, players) {
  for (const { id, delta } of players) {
    if (id) await changeCoins(db, id, delta);
  }
}

module.exports = { changeCoins, settlePlayers };
