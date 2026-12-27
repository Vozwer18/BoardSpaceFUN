const { createPool } = require("mysql2/promise");
const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { changeCoins } = require("./wallet.cjs");
const derive = require("node:util").promisify(scrypt);

function mysqlOptions(url) {
  const db = new URL(url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(db.hostname);
  return {
    host: db.hostname,
    port: Number(db.port || 3306),
    user: decodeURIComponent(db.username),
    password: decodeURIComponent(db.password),
    database: ["/defaultdb", "/", ""].includes(db.pathname)
      ? "boardspace"
      : db.pathname.slice(1),
    ssl: local
      ? undefined
      : {
          rejectUnauthorized: true,
          verifyIdentity: true,
          ca: process.env.MYSQL_CA?.replaceAll("\\n", "\n"),
        },
    charset: "utf8mb4",
    connectionLimit: 5,
    queueLimit: 50,
    connectTimeout: 6000,
    supportBigNumbers: true,
    bigNumberStrings: true,
  };
}
const keyFor = (password, salt) =>
  derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
const {
  idleSeconds,
  validSession,
  remainingMs,
  sessionToken,
  digest,
} = require("./session.cjs");
const fields = "a.player_id AS id,a.username,p.display_name AS name,a.avatar";
const users = "accounts a JOIN players p USING(player_id)";

async function transaction(pool, run) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await run(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function createAccounts(url) {
  const pool = url ? createPool(mysqlOptions(url)) : null;
  const { service, identity, settle } = require("./community.cjs").community(
    pool,
    transaction,
  );
  const cleanup = require("./messages.cjs").scheduleCleanup(pool);
  const attempts = new Map();
  let resetAt = 0,
    deriving = 0;
  function limited(req) {
    if (Date.now() >= resetAt) {
      attempts.clear();
      resetAt = Date.now() + 60000;
    }
    const ip = req.socket.remoteAddress;
    const count = (attempts.get(ip) || 0) + 1;
    attempts.set(ip, count);
    return count > 60 || deriving >= 6;
  }
  async function request(req, res, games) {
    const reply = (status, body) =>
      res
        .writeHead(status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        })
        .end(JSON.stringify(body));
    const route = req.url.slice("/api/".length);
    const token = sessionToken(req);
    const key = token && digest(token).toString("hex");
    const invitable = games?.invitable;
    function roomHeader(id) {
      const seat = games?.recovery(id);
      if (seat)
        res.setHeader(
          seat.connected ? "X-Active-Room" : "X-Resume-Room",
          seat.code,
        );
    }
    const secure =
      req.socket.encrypted ||
      req.headers["x-forwarded-proto"] === "https" ||
      process.env.RENDER;
    const cookie = (value) =>
      res.setHeader(
        "Set-Cookie",
        "bsf_session=" +
          value +
          "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
          (value ? idleSeconds : 0) +
          (secure ? "; Secure" : ""),
      );
    try {
      if (route === "session" && req.method === "GET" && !token)
        return reply(200, null);
      if (!pool) return reply(503, { error: "unavailable" });
      if (route === "social" && req.method === "GET")
        return await service(req, route, null, reply, invitable);
      if (route === "session" && req.method === "GET") {
        const [[row]] = await pool.execute(
          `SELECT ${fields},${remainingMs} AS ttl FROM ${users} JOIN account_sessions s ON s.player_id=a.player_id WHERE ${validSession}`,
          [digest(token)],
        );
        if (!row) return reply(200, null);
        const { ttl, ...profile } = row;
        res.setHeader("X-Session-Ms", String(ttl));
        roomHeader(profile.id);
        return reply(200, profile);
      }
      if (
        req.method !== "POST" ||
        ![
          "register",
          "login",
          "logout",
          "activity",
          "profile",
          "gift",
          "friend",
          "message",
          "messages",
          "invite",
        ].includes(route)
      )
        return reply(404, { error: "route" });
      if (
        (req.headers.origin &&
          URL.parse(req.headers.origin)?.host !== req.headers.host) ||
        req.headers["content-type"]?.split(";")[0] !== "application/json"
      )
        return reply(403, { error: "origin" });
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2048) return reply(413, { error: "size" });
      }
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return reply(400, { error: "invalid" });
      }
      // Only deliberate input extends a session. Read-only requests, including
      // social polling and reconnects, never slide the deadline.
      if (
        ["activity", "profile", "friend", "invite", "gift", "message"].includes(
          route,
        )
      ) {
        if (!token) return reply(401, { error: "expired" });
        const [updated] = await pool.execute(
          `UPDATE account_sessions s SET expires_at=NOW()+INTERVAL ${idleSeconds} SECOND WHERE ${validSession}`,
          [digest(token)],
        );
        if (!updated.affectedRows) return reply(401, { error: "expired" });
        cookie(token);
        games?.activity(key);
        if (route === "activity") return reply(200, null);
      }
      if (["gift", "friend", "invite", "message", "messages"].includes(route)) {
        if (["friend", "invite"].includes(route) && limited(req))
          return reply(429, { error: "busy" });
        return await service(req, route, data, reply, invitable);
      }
      if (route === "logout") {
        if (token)
          await pool.execute(
            "DELETE FROM account_sessions WHERE token_hash=?",
            [digest(token)],
          );
        if (key) games?.revoke(key);
        cookie("");
        return reply(200, null);
      }
      if (route === "profile") {
        const { name, avatar } = data || {};
        if (
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 16 ||
          !Number.isInteger(avatar) ||
          avatar < -1 ||
          avatar > 15
        )
          return reply(400, { error: "invalid" });
        if (!token) return reply(401, { error: "expired" });
        const [result] = await pool.execute(
          "UPDATE " +
            users +
            " JOIN account_sessions s ON s.player_id=a.player_id SET p.display_name=?,a.avatar=? WHERE " +
            validSession,
          [name.trim(), avatar, digest(token)],
        );
        if (!result.affectedRows) return reply(401, { error: "expired" });
        return reply(200, { name: name.trim(), avatar });
      }
      const { username, password } = data || {};
      if (
        typeof username !== "string" ||
        !/^[a-zA-Z0-9_]{3,16}$/.test(username) ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128
      )
        return reply(400, { error: "invalid" });
      if (limited(req)) return reply(429, { error: "busy" });
      const registration = route === "register";
      let account, salt, hash;
      deriving++;
      try {
        if (!registration) {
          const [rows] = await pool.execute(
            "SELECT " +
              fields +
              ",password_salt,password_hash FROM " +
              users +
              " WHERE username=?",
            [username],
          );
          account = rows[0];
        }
        salt = account?.password_salt || randomBytes(16);
        hash = await keyFor(password, salt);
      } finally {
        deriving--;
      }
      if (
        !registration &&
        (!account || !timingSafeEqual(hash, account.password_hash))
      )
        return reply(401, { error: "credentials" });
      const next = randomBytes(32).toString("hex");
      let reward = 0;
      // Release the expiry index range lock before concurrent session inserts.
      await pool.execute(
        "DELETE FROM account_sessions WHERE expires_at<=NOW() LIMIT 100",
      );
      const profile = await transaction(pool, async (db) => {
        if (registration) {
          const [result] = await db.execute(
            "INSERT INTO players(display_name) VALUES(?)",
            [username],
          );
          account = {
            id: String(result.insertId),
            username,
            name: username,
            avatar: -1,
          };
          await db.execute(
            "INSERT INTO accounts(player_id,username,password_salt,password_hash) VALUES(?,?,?,?)",
            [account.id, username, salt, hash],
          );
        }
        if (token)
          await db.execute("DELETE FROM account_sessions WHERE token_hash=?", [
            digest(token),
          ]);
        await db.execute(
          `INSERT INTO account_sessions(token_hash,player_id,expires_at) VALUES(?,?,NOW()+INTERVAL ${idleSeconds} SECOND)`,
          [digest(next), account.id],
        );
        await db.execute(
          "INSERT INTO wallets(player_id) VALUES(?) ON DUPLICATE KEY UPDATE balance=balance",
          [account.id],
        );
        if (!registration) {
          const [claim] = await db.execute(
            "INSERT IGNORE INTO daily_login_rewards(player_id,reward_day,amount) VALUES(?,DATE(UTC_TIMESTAMP()+INTERVAL 7 HOUR),5000)",
            [account.id],
          );
          if (claim.affectedRows) {
            reward = 5000;
            await changeCoins(db, account.id, reward);
          }
        }
        const { id, username: handle, name, avatar } = account;
        return { id, username: handle, name, avatar };
      });
      if (key) games?.rotate(key, profile.id, digest(next).toString("hex"));
      roomHeader(profile.id);
      if (reward) res.setHeader("X-Daily-Reward", String(reward));
      cookie(next);
      return reply(registration ? 201 : 200, profile);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") return reply(409, { error: "taken" });
      console.error("Account service:", error.code || error.name);
      return reply(503, { error: "unavailable" });
    }
  }
  return {
    request,
    identity,
    settle,
    close: () => {
      clearInterval(cleanup);
      return pool?.end();
    },
  };
}
module.exports = { createAccounts, mysqlOptions };
