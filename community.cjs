const { createHash } = require("node:crypto");
function community(pool, transaction) {
  const invites = new Map();
  async function identity(req) {
    const token = req.headers.cookie?.match(
      /(?:^|;\s*)bsf_session=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    if (!pool || !token) return null;
    const [rows] = await pool.execute(
      "SELECT a.player_id id,username,balance FROM account_sessions s JOIN accounts a USING(player_id) JOIN wallets USING(player_id) WHERE token_hash=? AND expires_at>NOW()",
      [createHash("sha256").update(token).digest()],
    );
    return rows[0] || null;
  }
  async function settle(summary) {
    return transaction(pool, async (db) => {
      const [receipt] = await db.execute(
        "INSERT IGNORE INTO sam_loc.settlements(hand_id,summary) VALUES (?,?)",
        [summary.id, JSON.stringify(summary)],
      );
      if (!receipt.affectedRows) return;
      for (const p of summary.players) {
        if (!p.id || !p.delta) continue;
        const [row] = await db.execute(
          "UPDATE wallets SET balance=CAST(balance AS SIGNED)+? WHERE player_id=? AND balance>=?",
          [p.delta, p.id, Math.max(0, -p.delta)],
        );
        if (!row.affectedRows) throw new Error("Wallet unavailable");
      }
    });
  }
  async function service(req, route, data, reply, invitable) {
    const me = await identity(req);
    if (!me) return reply(401, { error: "expired" });
    const { id } = me;
    for (const [key, v] of invites)
      if (v.expires < Date.now() || !invitable(v.sender, v.code))
        invites.delete(key);
    if (route === "social") {
      const [friends] = await pool.execute(
        "SELECT a.username,a.avatar,p.display_name name,f.accepted,f.requester=? outgoing FROM friendships f JOIN accounts a ON a.player_id=IF(f.lo=?,f.hi,f.lo) JOIN players p USING(player_id) WHERE f.lo=? OR f.hi=? ORDER BY f.accepted, a.username",
        [id, id, id, id],
      );
      return reply(200, {
        balance: Number(me.balance),
        friends: friends.map((f) => ({ ...f, outgoing: Number(f.outgoing) })),
        invites: [...invites.values()]
          .filter((v) => v.recipient === id)
          .map(({ username, code, game, stake, count }) => ({
            username,
            code,
            game,
            stake,
            count,
          })),
      });
    }
    if (route === "gift") {
      const code =
        typeof data?.code === "string" ? data.code.trim().toUpperCase() : "";
      if (!/^[A-Z0-9_-]{1,32}$/.test(code))
        return reply(400, { error: "gift" });
      const result = await transaction(pool, async (db) => {
        // Serialize the two caps and the wallet credit under the same code lock.
        const [[gift]] = await db.execute(
          "SELECT amount,per_account,redeemed,total_limit,expires_utc<=UTC_TIMESTAMP() expired FROM gift_codes WHERE code=? AND active=1 FOR UPDATE",
          [code],
        );
        if (!gift) return { error: "gift" };
        if (Number(gift.expired)) return { error: "ended" };
        if (
          gift.total_limit !== null &&
          Number(gift.redeemed) >= gift.total_limit
        )
          return { error: "exhausted" };
        if (gift.per_account !== null) {
          const [[row]] = await db.execute(
            "SELECT COUNT(*) n FROM gift_claims WHERE code=? AND player_id=?",
            [code, id],
          );
          if (Number(row.n) >= gift.per_account) return { error: "claimed" };
        }
        await db.execute(
          "INSERT INTO gift_claims(code,player_id,amount) VALUES(?,?,?)",
          [code, id, gift.amount],
        );
        await db.execute(
          "UPDATE gift_codes SET redeemed=redeemed+1 WHERE code=?",
          [code],
        );
        await db.execute(
          "UPDATE wallets SET balance=balance+? WHERE player_id=?",
          [gift.amount, id],
        );
        return { amount: gift.amount };
      });
      return reply(result.error ? 400 : 200, result);
    }
    const username = data?.username;
    if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,16}$/.test(username))
      return reply(400, { error: "username" });
    const [[other]] = await pool.execute(
      "SELECT player_id id FROM accounts WHERE username=?",
      [username],
    );
    if (!other || other.id === id) return reply(400, { error: "username" });
    const pair =
      BigInt(id) < BigInt(other.id) ? [id, other.id] : [other.id, id];
    if (route === "invite") {
      const settings = invitable(id, data.code);
      const [[ok]] = await pool.execute(
        "SELECT 1 FROM friendships WHERE lo=? AND hi=? AND accepted=1",
        pair,
      );
      if (!settings || !ok) return reply(400, { error: "invite" });
      invites.set(id + "-" + other.id, {
        sender: id,
        recipient: other.id,
        username: me.username,
        code: data.code,
        game: settings.game || "city",
        stake: settings.stake,
        count: settings.count,
        expires: Date.now() + 120000,
      });
      return reply(200, { ok: true });
    }
    if (data.action === "add") {
      await pool.execute(
        "INSERT IGNORE INTO friendships(lo,hi,requester) VALUES(?,?,?)",
        [...pair, id],
      );
    } else if (data.action === "accept") {
      await pool.execute(
        "UPDATE friendships SET accepted=1 WHERE lo=? AND hi=? AND requester=?",
        [...pair, other.id],
      );
    } else if (data.action === "remove") {
      await pool.execute("DELETE FROM friendships WHERE lo=? AND hi=?", pair);
      invites.delete(id + "-" + other.id);
      invites.delete(other.id + "-" + id);
    } else return reply(400, { error: "invalid" });
    return reply(200, { ok: true });
  }
  return { service, identity, settle };
}
module.exports = { community };
