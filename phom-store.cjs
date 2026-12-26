// The caller wraps this receipt and all shared wallet movements in one transaction.
async function recordPhom(db, hand) {
  const { id, room, stake, dealer, result, players, transfers } = hand;
  await db.execute(
    "INSERT INTO phom.rooms(room_id,room_code,stake,listed,enable_u_khan,enable_den_chot) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE room_id=room_id",
    [
      room.id,
      room.code,
      stake,
      room.listed,
      room.enableUKhan,
      room.enableDenChot,
    ],
  );
  try {
    await db.execute(
      "INSERT INTO phom.settlements(hand_id,room_id,dealer_seat,winner_seat,reason,den_seat,den_reason,summary) VALUES (?,?,?,?,?,?,?,?)",
      [
        id,
        room.id,
        dealer,
        result.winner,
        result.reason,
        result.denSeat,
        result.denReason,
        JSON.stringify(hand),
      ],
    );
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return false;
    throw err;
  }
  for (const p of players)
    await db.execute(
      "INSERT INTO phom.hand_players(hand_id,seat_no,player_id,is_bot,display_name,placement,deadwood_points,is_mom,coin_delta,details) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [
        id,
        p.i,
        p.id,
        !p.id,
        p.name,
        p.place,
        p.points,
        p.isMom,
        p.delta,
        JSON.stringify(p.details),
      ],
    );
  for (const [seq, v] of transfers.entries())
    await db.execute(
      "INSERT INTO phom.transfers(hand_id,seq,from_seat,to_seat,reason,multiplier,amount) VALUES (?,?,?,?,?,?,?)",
      [id, seq, v.from, v.to, v.why, v.multiple, v.amount],
    );
  return true;
}
module.exports = { recordPhom };
