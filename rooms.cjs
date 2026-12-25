const { randomBytes, randomInt } = require("node:crypto");
const { durations } = require("./game-data.js");
const { createMatch } = require("./room-engine.cjs");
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
function createRooms({ graceMs = 90000 } = {}) {
  const rooms = new Map();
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
    room.seats[i] = null;
    if (!room.seats.some((q) => q && !q.bot)) {
      room.game?.stop();
      rooms.delete(room.code);
      return;
    }
    if (room.game) {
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
  }
  function connect(ws) {
    let room, p;
    const handshake = setTimeout(() => ws.close(4000), 10000);
    let period = Date.now(),
      messages = 0;
    const reject = (reason) => send(ws, { type: "error", reason });
    function enter(msg) {
      if (msg.type === "resume") {
        room = rooms.get(msg.code);
        p = find(room, msg.token);
        if (!p) return ws.close(4004);
        clearTimeout(p.timer);
        p.ws?.close(4009);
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
          room = { code, settings, seats: Array(settings.count).fill(null) };
          rooms.set(code, room);
        } else if (msg.type === "join") {
          room = rooms.get(msg.code);
          if (!room) return ws.close(4004);
          if (room.game) return ws.close(4005);
        } else return ws.close(4000);
        const i = room.seats.indexOf(null);
        if (i < 0) return ws.close(4006);
        let unique = name,
          num = 2;
        while (room.seats.some((q) => q?.name === unique))
          unique = name + " " + num++;
        p = {
          name: unique,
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
      send(ws, { type: "welcome", code: room.code, token: p.token });
      lobby(room);
      if (room.game) send(ws, room.game.snapshot());
    }
    function reset() {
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
      if (msg.type === "leave") {
        p.ws = null;
        remove(room, p);
        return ws.close(1000);
      }
      const i = room.seats.indexOf(p),
        host = p === room.host;
      const { seats, settings, game } = room;
      if (game) {
        if (msg.type === "answer") {
          if (!game.answer(i, msg)) reject("invalid");
        } else if (msg.type === "control") game.resume(i);
        else if (host && game.done && msg.type === "again") reset();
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
          if (!host) return reject("invalid");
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
          if (groups.size < 2) return reject("teams");
          room.game = createMatch(
            settings,
            seats,
            (msg) => broadcast(room, msg),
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
    ws.on("message", (data, binary) => {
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
      p.timer = setTimeout(() => remove(room, p), graceMs);
      p.timer.unref();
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
      room.game?.stop();
    }
    rooms.clear();
  }
  return { connect, audio, close };
}
module.exports = { createRooms };
