const { randomBytes, randomInt, randomUUID } = require("node:crypto");
const { durations } = require("./game-data.js");
const { createMatch } = require("./room-engine.cjs");
const { createPhom } = require("./phom-engine.cjs");
const { createTienLen } = require("./tienlen-engine.cjs");
const cardGame = (s) => ["sam", "phom", "tienlen"].includes(s?.game);
const sizes = (game) => (game === "sam" ? [4, 5] : [2, 3, 4]);
const seatsRequired = 2;
const { createSam } = require("./sam-engine.cjs");
const { minimum } = require("./sam-rules.js");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const inRange = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const badge = (n) => (inRange(n, 0, 15) ? n : 7);
const botNames = [
  "Milo",
  "PandaLee",
  "LunaCat",
  "BunnyVale",
  "OwlRay",
  "SunnyFox",
];

function options(s) {
  if (cardGame(s)) {
    const { count, stake } = s;
    if (!sizes(s.game).includes(count) || !inRange(stake, 10, 50000))
      return null;
    return {
      game: s.game,
      ...(s.game === "tienlen" ? { dutBa: s.dutBa === true } : {}),
      ...(s.game === "phom"
        ? {
            enableUKhan: s.enableUKhan !== false,
            enableDenChot: s.enableDenChot !== false,
          }
        : {}),
      count,
      stake,
      teamSize: 1,
      practice: s.practice === true,
      listed: s.listed === true,
    };
  }
  if (
    !s ||
    ![4, 5, 6].includes(s.count) ||
    !inRange(s.map, 0, 3) ||
    ![1, 2, 3].includes(s.teamSize) ||
    s.count % s.teamSize ||
    !durations.includes(s.minutes) ||
    !inRange(s.cash, 2000, 10000) ||
    s.cash % 100 ||
    !inRange(s.bonus, 300, 1000) ||
    s.bonus % 100 ||
    !inRange(s.festivalCount, 2, 5) ||
    !["line", "triple", "resort"].every((k) => typeof s.wins?.[k] === "boolean")
  )
    return null;
  const { count, map, teamSize, minutes, cash, bonus, festivalCount } = s;
  const { line, triple, resort } = s.wins;
  return {
    count,
    map,
    teamSize,
    minutes,
    cash,
    bonus,
    festivalCount,
    wins: { line, triple, resort },
  };
}
function send(ws, msg) {
  if (ws?.readyState !== 1) return;
  if (ws.bufferedAmount > 512 * 1024) return ws.terminate();
  ws.send(JSON.stringify(msg));
}
const { idleSeconds } = require("./session.cjs");
function createRooms({
  idleMs = idleSeconds * 1000,
  graceMs = idleMs,
  settle,
} = {}) {
  const rooms = new Map();
  const reserved = new Set();
  // A socket closing does not start a new idle window. Keep the same
  // deadline across reconnects, including repeated network failures.
  function expire(room, p) {
    const ws = p.ws;
    p.ws = null;
    ws?.close(4015);
    remove(room, p);
  }
  function arm(room, p, until) {
    clearTimeout(p.timer);
    p.until = until;
    p.timer = setTimeout(
      () => expire(room, p),
      Math.max(0, until - Date.now()),
    );
    p.timer.unref();
  }
  function* seatsFor(key) {
    if (!key) return;
    for (const room of rooms.values())
      for (const p of room.seats)
        if (p && !p.bot && p.sessionKey === key) yield [room, p];
  }
  function activity(key) {
    for (const [room, p] of seatsFor(key))
      if (p.ws && p.until > Date.now()) arm(room, p, Date.now() + idleMs);
  }
  function rotate(key, id, nextKey) {
    for (const [room, p] of seatsFor(key)) {
      if (!nextKey || p.playerId !== id || p.until <= Date.now()) {
        expire(room, p);
        continue;
      }
      // Re-authentication as the same player keeps the existing seat.
      p.sessionKey = nextKey;
      arm(room, p, Date.now() + idleMs);
    }
  }
  function recovery(id) {
    if (!id) return;
    let best;
    for (const room of rooms.values())
      for (const p of room.seats) {
        if (p?.playerId !== id || p.bot || p.until <= Date.now()) continue;
        if (!best || p.until > best.until)
          best = { code: room.code, connected: !!p.ws, until: p.until };
      }
    return best;
  }
  // Only publish the table summary. Never pass seats, tokens or cards to the directory.
  function tables(game = "sam") {
    const list = [];
    for (const room of rooms.values()) {
      const { settings: s, seats, host, code } = room;
      if (!cardGame(s) || s.game !== game || !s.listed || !host?.ws) continue;
      const occupied = seats.filter(Boolean).length;
      list.push({
        code,
        count: s.count,
        stake: s.stake,
        practice: s.practice,
        occupied,
        bots: seats.filter((q) => q?.bot).length,
        playing: !!room.game,
      });
    }
    return list.sort(
      (a, b) =>
        Number(a.playing || a.occupied === a.count) -
          Number(b.playing || b.occupied === b.count) ||
        a.stake - b.stake ||
        b.occupied - a.occupied,
    );
  }
  function invitable(id, code) {
    const room = rooms.get(code);
    if (
      room &&
      (!room.game || cardGame(room.settings)) &&
      room.seats.includes(null) &&
      room.seats.some((q) => q?.ws && q.playerId === id)
    )
      return room.settings;
  }
  function paid(room) {
    return cardGame(room.settings) && !room.settings.practice;
  }
  function release(room, p) {
    if (paid(room) && p.playerId) reserved.delete(p.playerId);
  }
  async function finishCards(room, summary) {
    await settle(summary);
    for (const change of summary.players) {
      const p = room.seats[change.i];
      if (!change.id) continue;
      p.balance += change.delta;
    }
  }
  function eject(room, p, code) {
    clearTimeout(p.timer);
    p.audio?.close(4004);
    const ws = p.ws;
    p.ws = null;
    ws?.close(code);
    release(room, p);
    room.seats[room.seats.indexOf(p)] = null;
  }
  function startCards(room) {
    const { seats, settings } = room;
    clearTimeout(room.timer);
    room.nextAt = null;
    let first = seats.indexOf(room.lastWinner);
    if (first < 0 && room.winnerSlot != null) {
      for (let step = 1; step <= seats.length; step++) {
        const i = (room.winnerSlot + step) % seats.length;
        if (seats[i]) {
          first = i;
          break;
        }
      }
    }
    room.lastWinner = null;
    for (const p of seats)
      if (p) {
        p.watching = false;
        p.ready = p.bot;
      }
    const participants = seats.slice();
    const createCards = {
      sam: createSam,
      phom: createPhom,
      tienlen: createTienLen,
    }[settings.game];
    room.game = createCards(
      settings,
      seats,
      (i, msg) => send(seats[i]?.ws, msg),
      (summary) => finishCards(room, summary),
      undefined,
      {
        first,
        firstHand: room.winnerSlot == null,
        room: {
          id: room.id,
          code: room.code,
          listed: settings.listed,
          enableUKhan: settings.enableUKhan,
          enableDenChot: settings.enableDenChot,
        },
        onDone({ winner }) {
          // A new occupant cannot inherit the winner's priority.
          room.lastWinner = participants[winner];
          room.winnerSlot = winner;
          for (const p of seats)
            if (p && (p.departed || p.kicked)) eject(room, p, 4014);
          if (!seats.some((p) => p && !p.bot)) return rooms.delete(room.code);
          room.nextAt = Date.now() + 7000;
          room.timer = setTimeout(() => rematch(room, true), 7000);
          lobby(room);
        },
      },
    );
    lobby(room);
    room.game.start();
  }
  function rematch(room, force = false) {
    if (!room.game?.done || !room.nextAt) return;
    const { seats, settings } = room;
    if (!force && seats.some((p) => p && !p.bot && (!p.ws || !p.ready))) return;
    if (paid(room)) {
      for (const p of seats)
        if (p && !p.bot && p.balance < minimum(settings.count, settings.stake))
          eject(room, p, 4012);
    }
    if (!seats.includes(room.host))
      room.host = seats.find((p) => p?.ws) || seats.find((p) => p && !p.bot);
    if (!room.host) {
      clearTimeout(room.timer);
      return rooms.delete(room.code);
    }
    if (
      seats.filter(Boolean).length < seatsRequired ||
      seats.some((p) => p && !p.bot && !p.ws)
    ) {
      if (!force) return lobby(room);
      room.game = null;
      room.nextAt = null;
      for (const p of seats)
        if (p) {
          p.watching = false;
          p.ready = p.bot;
        }
      return lobby(room);
    }
    startCards(room);
  }
  function find(room, token) {
    return (
      typeof token === "string" && room?.seats.find((p) => p?.token === token)
    );
  }
  function broadcast(room, msg) {
    for (const p of room.seats) if (p?.ws) send(p.ws, msg);
  }
  function lobby(room) {
    const seats = room.seats.map((p) =>
      p
        ? {
            name: p.name,
            ...(cardGame(room.settings)
              ? {
                  watching: !!p.watching,
                  kicked: !!p.kicked,
                  balance:
                    Number.isFinite(p.balance) && !p.bot ? p.balance : null,
                }
              : {}),
            bot: p.bot,
            pic: p.pic,
            mascot: p.mascot,
            ready: p.ready,
            connected: p.bot || !!p.ws,
          }
        : null,
    );
    room.seats.forEach((p, i) => {
      if (p?.ws)
        send(p.ws, {
          type: "room",
          nextIn: room.nextAt
            ? Math.max(0, room.nextAt - Date.now())
            : undefined,
          code: room.code,
          settings: room.settings,
          host: room.seats.indexOf(room.host),
          self: i,
          seats,
          playing: !!room.game,
        });
    });
  }
  function remove(room, p) {
    clearTimeout(p.timer);
    const i = room.seats.indexOf(p);
    if (i < 0) return;
    p.audio?.close(4004);
    if (
      cardGame(room.settings) &&
      room.game &&
      !room.game.done &&
      !p.watching
    ) {
      room.seats[i] = { ...p, ws: null, bot: true, departed: true };
      if (!paid(room) && !room.seats.some((q) => q && !q.bot)) {
        room.game.stop();
        return rooms.delete(room.code);
      }
      room.game.replace(i);
      if (p === room.host) room.host = room.seats.find((q) => q && !q.bot);
      return lobby(room);
    }
    release(room, p);
    room.seats[i] = null;
    if (!room.seats.some((q) => q && !q.bot)) {
      // A spectator may be the last connection while departed players still owe a settlement.
      if (paid(room) && room.game && !room.game.done) {
        room.host = null;
        return;
      }
      clearTimeout(room.timer);
      room.game?.stop();
      rooms.delete(room.code);
      return;
    }
    if (room.game && !cardGame(room.settings)) {
      room.seats[i] = {
        bot: true,
        name: p.name,
        mascot: p.mascot,
        pic: p.pic,
        ready: true,
      };
      room.game.replace(i);
    }
    if (p === room.host)
      room.host =
        room.seats.find((q) => q?.ws) || room.seats.find((q) => q && !q.bot);
    lobby(room);
    if (room.nextAt) rematch(room);
  }
  function connect(ws, authenticate) {
    let identity,
      authenticating = false;
    let room, p;
    const handshake = setTimeout(() => ws.close(4000), 10000);
    let period = Date.now(),
      messages = 0;
    const reject = (reason) => send(ws, { type: "error", reason });
    function enter(msg) {
      const returning = msg.type === "resume" || msg.type === "recover";
      if (returning) {
        room = rooms.get(msg.code);
        // A signed-in player can recover without browser storage. Guest
        // seats always require their randomly generated private token.
        p =
          msg.type === "recover"
            ? identity?.id &&
              room?.seats.find((q) => q?.playerId === identity.id && !q.bot)
            : find(room, msg.token);
        if (!p || p.bot || (p.playerId && identity?.id !== p.playerId))
          return ws.close(4004);
        if (p.until <= Date.now()) {
          expire(room, p);
          return ws.close(4015);
        }
        if (msg.passive && p.ws?.readyState === 1) return ws.close(4009);
        const old = p.ws;
        p.ws = null;
        old?.close(4009);
        p.audio?.close(4004);
      } else {
        if (typeof msg.name !== "string") return ws.close(4000);
        const name = msg.name
          .replace(/[\p{Cc}\p{Cf}]/gu, "")
          .trim()
          .slice(0, 20);
        if (!name) return ws.close(4000);
        if (msg.type === "create") {
          const settings = options(msg.settings);
          if (!settings || rooms.size >= 100) return ws.close(4000);
          let code;
          do {
            code = Array.from(
              { length: 8 },
              () => alphabet[randomInt(alphabet.length)],
            ).join("");
          } while (rooms.has(code));
          room = {
            id: randomUUID(),
            code,
            settings,
            seats: Array(settings.count).fill(null),
          };
          rooms.set(code, room);
        } else if (msg.type === "quick") {
          const kind = msg.game ?? "sam";
          if (
            !["sam", "phom", "tienlen"].includes(kind) ||
            typeof msg.practice !== "boolean" ||
            ![0, ...sizes(kind)].includes(msg.count)
          )
            return ws.close(4000);
          if (!msg.practice && !identity) return ws.close(4010);
          // Choose and allocate in the same synchronous step, including for competing joins.
          const choice = tables(kind).find(
            (t) =>
              !t.playing &&
              t.occupied < t.count &&
              t.practice === msg.practice &&
              (!msg.count || t.count === msg.count) &&
              (t.practice ||
                Number(identity.balance) >= minimum(t.count, t.stake)),
          );
          if (!choice) return ws.close(4013);
          room = rooms.get(choice.code);
        } else if (msg.type === "join") {
          room = rooms.get(msg.code);
          if (!room) return ws.close(4004);
          if (room.game && !cardGame(room.settings)) return ws.close(4005);
        } else return ws.close(4000);
        if (
          identity &&
          room.seats.some((q) => q?.playerId === identity.id && !q.bot)
        )
          return ws.close(4009);
        const i = room.seats.indexOf(null);
        if (i < 0) return ws.close(4006);
        if (paid(room)) {
          const rejectCode = !identity
            ? 4010
            : reserved.has(identity.id)
              ? 4011
              : Number(identity.balance) <
                  minimum(room.settings.count, room.settings.stake)
                ? 4012
                : 0;
          if (rejectCode) {
            if (!room.host) rooms.delete(room.code);
            return ws.close(rejectCode);
          }
          reserved.add(identity.id);
        }
        let unique = name,
          num = 2;
        while (room.seats.some((q) => q?.name === unique))
          unique = name + " " + num++;
        p = {
          name: unique,
          watching: !!room.game,
          playerId: identity?.id,
          balance: Number(identity?.balance),
          token: randomBytes(24).toString("hex"),
          bot: false,
          mascot: badge(msg.mascot),
          pic: badge(msg.pic),
          ready: false,
        };
        room.seats[i] = p;
        room.host ??= p;
      }
      clearTimeout(handshake);
      p.ws = ws;
      if (p.playerId) p.sessionKey = identity.sessionKey;
      const until = Math.min(
        p.until ?? Date.now() + idleMs,
        identity?.expiresAt ?? Infinity,
      );
      arm(room, p, until);
      if (returning) room.game?.resume(room.seats.indexOf(p));
      send(ws, {
        type: "welcome",
        code: room.code,
        token: p.token,
        playerId: p.playerId,
        remaining: until - Date.now(),
      });
      lobby(room);
      if (room.game) send(ws, room.game.snapshot(room.seats.indexOf(p)));
    }
    function reset() {
      clearTimeout(room.timer);
      room.game?.stop();
      room.game = null;
      for (const q of room.seats) if (q && !q.bot) q.ready = false;
      lobby(room);
    }
    function interrupted(error) {
      console.error("Game stopped", error);
      reset();
      broadcast(room, { type: "error", reason: "game" });
    }
    function handle(msg) {
      if (!p) return enter(msg);
      if (p.ws !== ws) return;
      if (p.until <= Date.now()) return expire(room, p);
      if (!p.playerId) arm(room, p, Date.now() + idleMs);
      if (msg.type === "activity") return;
      if (msg.type === "leave") {
        p.ws = null;
        remove(room, p);
        return ws.close(1000);
      }
      const i = room.seats.indexOf(p),
        host = p === room.host;
      const { seats, settings, game } = room;
      if (msg.type === "chat") {
        if (!game || i < 0 || p.chatAfter > Date.now()) return;
        const text =
          typeof msg.text === "string"
            ? msg.text.replace(/[\x00-\x1f\x7f]/g, " ").trim()
            : "";
        const sticker = inRange(msg.emoji, 0, 8);
        if (
          sticker
            ? msg.text !== undefined
            : msg.emoji !== undefined || !text || [...text].length > 100
        )
          return;
        p.chatAfter = Date.now() + 750;
        return broadcast(room, {
          type: "chat",
          seat: i,
          ...(sticker ? { emoji: msg.emoji } : { text }),
        });
      }
      if (cardGame(settings) && msg.type === "kick") {
        const target = seats[msg.slot];
        if (
          !host ||
          !inRange(msg.slot, 0, seats.length - 1) ||
          !target ||
          target.bot ||
          target === p
        )
          return reject("invalid");
        if (game && !game.done) target.kicked = true;
        else eject(room, target, 4014);
        lobby(room);
        if (room.nextAt) rematch(room);
        return;
      }
      if (game) {
        if (
          cardGame(settings) &&
          game.done &&
          msg.type === "ready" &&
          msg.id === game.id
        ) {
          p.ready = true;
          lobby(room);
          return rematch(room);
        }
        if (msg.type === "answer") {
          if (!game.answer(i, msg)) reject("invalid");
        } else if (msg.type === "control") game.resume(i);
        else if (
          !cardGame(settings) &&
          host &&
          game.done &&
          msg.type === "again"
        )
          reset();
        else reject("invalid");
        return;
      }
      const slot = msg.slot;
      switch (msg.type) {
        case "ready":
          p.ready = !p.ready;
          break;
        case "mascot":
          if (!inRange(msg.mascot, 0, 15)) return reject("invalid");
          p.mascot = msg.mascot;
          break;
        case "move":
          if (!inRange(slot, 0, seats.length - 1) || seats[slot])
            return reject("invalid");
          seats[slot] = p;
          seats[i] = null;
          p.ready = false;
          break;
        case "bot": {
          if (
            !host ||
            !inRange(slot, 0, seats.length - 1) ||
            (seats[slot] && !seats[slot].bot)
          )
            return reject("invalid");
          const mascot = [7, 6, 4, 11, 8, 5][slot];
          seats[slot] = seats[slot]
            ? null
            : {
                name: botNames[slot],
                bot: true,
                ready: true,
                mascot,
                pic: mascot,
              };
          break;
        }
        case "rules": {
          if (!host || cardGame(settings) || cardGame(msg.settings))
            return reject("invalid");
          const next = options(msg.settings);
          if (
            !next ||
            ["count", "teamSize", "map", "minutes"].some(
              (k) => next[k] !== settings[k],
            )
          )
            return reject("invalid");
          room.settings = next;
          return reset();
        }
        case "start": {
          if (
            !host ||
            seats.some((q) => q && !q.bot && (!q.ws || (q !== p && !q.ready)))
          )
            return reject("ready");
          const groups = new Set();
          seats.forEach((q, j) => {
            if (q) groups.add(Math.floor(j / settings.teamSize));
          });
          if (groups.size < seatsRequired) return reject("teams");
          if (
            paid(room) &&
            seats.some(
              (q) =>
                q &&
                !q.bot &&
                q.balance < minimum(settings.count, settings.stake),
            )
          )
            return reject("funds");
          if (cardGame(settings)) return startCards(room);
          room.game = createMatch(
            settings,
            seats,
            (msg) =>
              msg.type === "effect" && msg.player != null
                ? send(seats[msg.player]?.ws, msg)
                : broadcast(room, msg),
            interrupted,
          );
          lobby(room);
          room.game.start();
          return;
        }
        default:
          return reject("invalid");
      }
      lobby(room);
    }
    ws.on("message", async (data, binary) => {
      if (ws.readyState !== 1) return;
      if (Date.now() - period >= 1000) {
        period = Date.now();
        messages = 0;
      }
      if (binary || ++messages > 20) return ws.close(4000);
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return ws.close(4000);
      }
      if (typeof msg?.type !== "string") return ws.close(4000);
      try {
        if (!p && authenticate) {
          if (authenticating) return ws.close(4000);
          authenticating = true;
          identity = await authenticate();
          if (ws.readyState !== 1) return;
        }
        handle(msg);
      } catch (e) {
        if (room && p?.ws === ws) interrupted(e);
        else ws.close(4000);
      }
    });
    ws.on("close", () => {
      clearTimeout(handshake);
      if (p?.ws !== ws) return;
      p.ws = null;
      p.audio?.close(4004);
      arm(room, p, Math.min(p.until, Date.now() + graceMs));
      lobby(room);
    });
  }
  function audio(ws, code, token) {
    const p = find(rooms.get(code), token);
    if (!p?.ws) return null;
    p.audio?.close(4004);
    p.audio = ws;
    ws.once("close", () => {
      if (p.audio === ws) p.audio = null;
    });
    return p.name;
  }
  function close() {
    for (const room of rooms.values()) {
      for (const p of room.seats) clearTimeout(p?.timer);
      clearTimeout(room.timer);
      room.game?.stop();
    }
    rooms.clear();
  }
  return {
    connect,
    audio,
    close,
    invitable,
    tables,
    recovery,
    activity,
    rotate,
    revoke: (key) => rotate(key),
  };
}
module.exports = { createRooms };
