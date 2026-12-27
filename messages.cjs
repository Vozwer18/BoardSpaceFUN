// The database clock controls both the visibility boundary and garbage collection.
const cutoff = "CURRENT_TIMESTAMP(3) - INTERVAL 72 HOUR";
const pageSize = 50;
async function purgeMessages(pool) {
  let result;
  do {
    [result] = await pool.query(
      `DELETE FROM private_messages WHERE sent_at <= ${cutoff} ORDER BY sent_at LIMIT 1000`,
    );
  } while (result.affectedRows === 1000);
}

function scheduleCleanup(pool) {
  if (!pool) return;
  let running = false;
  async function sweep() {
    if (running) return;
    running = true;
    try {
      await purgeMessages(pool);
    } catch (error) {
      console.error("Private message cleanup:", error.code || error.name);
    } finally {
      running = false;
    }
  }
  sweep();
  return setInterval(sweep, 60000).unref();
}

// Keep the index lookup per friend bounded even for busy conversations.
async function friendsWithMessages(pool, id) {
  const base = `FROM friendships f
     JOIN accounts a ON a.player_id=IF(f.lo=?,f.hi,f.lo)
     JOIN players p USING(player_id)`;
  const fields =
    "a.username,a.avatar,p.display_name name,f.accepted,f.requester=? outgoing";
  const filter = "WHERE f.lo=? OR f.hi=? ORDER BY f.accepted,a.username";
  let rows;
  try {
    [rows] = await pool.execute(
      `SELECT ${fields},m.body preview,m.sender=? mine,UNIX_TIMESTAMP(m.sent_at)*1000 sentAt,
       m.sender<>? AND m.seen=0 unread
       ${base}
       LEFT JOIN private_messages m ON m.message_id=(
         SELECT message_id FROM private_messages
         WHERE lo=f.lo AND hi=f.hi AND f.accepted=1 AND sent_at > ${cutoff}
         ORDER BY message_id DESC LIMIT 1)
       ${filter}`,
      [id, id, id, id, id, id],
    );
  } catch (error) {
    // Existing Docker deployments may receive the code before migration 007.
    // Preserve the wallet, friend list and room invites during that window.
    if (error.code !== "ER_NO_SUCH_TABLE") throw error;
    [rows] = await pool.execute(`SELECT ${fields} ${base} ${filter}`, [
      id,
      id,
      id,
      id,
    ]);
  }
  return rows.map((f) => ({
    ...f,
    outgoing: Number(f.outgoing),
    mine: !!Number(f.mine),
    unread: !!Number(f.unread),
    sentAt: Number(f.sentAt || 0),
  }));
}

function messaging(pool, transaction) {
  const sends = new Map();
  let resetAt = 0;
  return async function thread(pair, id, route, data, reply) {
    const { before, after } = data;
    const send = route === "message";
    const text = typeof data.text === "string" ? data.text.trim() : "";
    if (send) {
      if (!text || [...text].length > 500 || !text.isWellFormed())
        return reply(400, { error: "message" });
      if (Date.now() >= resetAt) {
        sends.clear();
        resetAt = Date.now() + 60000;
      }
      const count = sends.get(id) || 0;
      if (count >= 60) return reply(429, { error: "busy" });
      sends.set(id, count + 1);
    } else if (
      (before !== undefined && after !== undefined) ||
      [before, after].some(
        (v) =>
          v !== undefined &&
          (typeof v !== "string" || !/^[1-9]\d{0,19}$/.test(v)),
      )
    ) {
      return reply(400, { error: "cursor" });
    }
    const result = await transaction(pool, async (db) => {
      // Lock the pair so removal and concurrent sends cannot race the membership check.
      const [[friend]] = await db.execute(
        "SELECT 1 FROM friendships WHERE lo=? AND hi=? AND accepted=1 FOR UPDATE",
        pair,
      );
      if (!friend) return null;
      if (send) {
        await db.execute(
          "INSERT INTO private_messages(lo,hi,sender,body) VALUES(?,?,?,?)",
          [...pair, id, text],
        );
        return { ok: true };
      }
      const cursor = before || after;
      const [rows] = await db.execute(
        `SELECT message_id id, sender=? mine,body text,UNIX_TIMESTAMP(sent_at)*1000 sentAt
          FROM private_messages WHERE lo=? AND hi=? AND sent_at > ${cutoff}
          ${cursor ? "AND message_id " + (before ? "<" : ">") + " CAST(? AS UNSIGNED)" : ""}
          ORDER BY message_id ${after ? "ASC" : "DESC"} LIMIT ${pageSize + 1}`,
        [id, ...pair, ...(cursor ? [cursor] : [])],
      );
      const more = rows.length > pageSize;
      if (more) rows.pop();
      if (!after) rows.reverse();
      const messages = rows.map((m) => ({
        ...m,
        mine: !!Number(m.mine),
        sentAt: Number(m.sentAt),
      }));
      if (messages.some((m) => !m.mine))
        await db.execute(
          "UPDATE private_messages SET seen=1 WHERE lo=? AND hi=? AND sender<>? AND seen=0 AND message_id BETWEEN ? AND ?",
          [...pair, id, messages[0].id, messages.at(-1).id],
        );
      return { messages, more, now: Date.now() };
    });
    if (!result) return reply(403, { error: "friends" });
    return reply(send ? 201 : 200, result);
  };
}
module.exports = {
  messaging,
  friendsWithMessages,
  scheduleCleanup,
  purgeMessages,
};
