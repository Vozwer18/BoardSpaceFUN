// Same-origin game and voice endpoints. Room state stays in memory.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomInt } = require("node:crypto");
const { WebSocketServer, WebSocket } = require("ws");

const { createAccounts } = require("./accounts.cjs");
const { createRooms } = require("./rooms.cjs");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const frameSize = 640; // 20 ms of mono PCM16 at 16 kHz
const staticTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

function serve(req, res) {
  const route = req.url.split("?")[0];
  if (route === "/healthz" && ["GET", "HEAD"].includes(req.method))
    return res
      .writeHead(200, {
        "Content-Type": "text/plain",
        "Cache-Control": "no-store",
      })
      .end("ok");
  const file = route === "/" ? "/index.html" : route;
  const type = staticTypes[path.extname(file)];
  const allowed =
    /^\/(?:index\.html|[a-z-]+\.(?:js|css)|assets\/(?:sfx\/)?[\w.-]+)$/.test(
      file,
    );
  if (!type || !allowed || !["GET", "HEAD"].includes(req.method)) {
    return res.writeHead(404).end();
  }
  fs.readFile(path.join(__dirname, file), (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Permissions-Policy": "microphone=(self), camera=()",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
}

function createServer(options) {
  const accounts = createAccounts(options?.mysqlUrl ?? process.env.MYSQL_URL);
  const games = createRooms({ ...options, settle: accounts.settle });
  const server = http.createServer((req, res) => {
    if (
      req.method === "GET" &&
      ["/api/sam/tables", "/api/phom/tables", "/api/tienlen/tables"].includes(
        req.url,
      )
    )
      return res
        .writeHead(200, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        })
        .end(JSON.stringify(games.tables(req.url.split("/")[2])));
    if (req.url.startsWith("/api/")) return accounts.request(req, res, games);
    serve(req, res);
  });
  const rooms = new Map();
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  server.on("upgrade", (req, socket, head) => {
    const origin = URL.parse(req.headers.origin);
    if (
      !["/game", "/voice"].includes(req.url) ||
      !origin ||
      !["http:", "https:"].includes(origin.protocol) ||
      origin.host !== req.headers.host ||
      sockets.clients.size >= 300
    ) {
      return socket.destroy();
    }
    sockets.handleUpgrade(req, socket, head, (ws) => {
      ws.alive = true;
      ws.on("pong", () => {
        ws.alive = true;
      });
      ws.on("error", () => ws.terminate());
      if (req.url === "/game") games.connect(ws, () => accounts.identity(req));
      else connect(ws);
    });
  });

  function connect(ws) {
    let room, member, code;
    let windowStart = Date.now(),
      frames = 0,
      commands = 0;
    const timeout = setTimeout(() => ws.close(4000, "Timeout"), 8000);
    function announce() {
      const members = Array.from(room.values());
      for (const [peer, self] of room) {
        if (peer.readyState === WebSocket.OPEN)
          peer.send(JSON.stringify({ code, self: self.id, members }));
      }
    }
    ws.on("close", () => {
      clearTimeout(timeout);
      if (!room?.delete(ws)) return;
      if (room.size === 0) rooms.delete(code);
      else announce();
    });
    ws.on("message", (data, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (Date.now() - windowStart >= 1000) {
        frames = commands = 0;
        windowStart = Date.now();
      }
      if (binary) {
        if (!member?.mic || data.length !== frameSize || ++frames > 80) return;
        // Prefix the speaker's server-assigned slot. Never send audio back to them.
        const packet = Buffer.concat([Buffer.from([member.id]), data]);
        for (const peer of room.keys()) {
          if (
            peer !== ws &&
            peer.readyState === WebSocket.OPEN &&
            peer.bufferedAmount < 32000
          )
            peer.send(packet);
        }
        return;
      }
      if (++commands > 12) return ws.close(4000, "Too many updates");
      let command;
      try {
        command = JSON.parse(data.toString());
      } catch {
        return ws.close(4000, "Invalid request");
      }
      if (member) {
        if (typeof command?.mic !== "boolean")
          return ws.close(4000, "Invalid request");
        if (member.mic !== command.mic) {
          member.mic = command.mic;
          announce();
        }
        return;
      }
      let name;
      if (command?.game) {
        name = games.audio(ws, command.game, command.token);
        if (!name) return ws.close(4004);
        code = command.game;
        if (!rooms.has(code)) rooms.set(code, new Map());
      } else {
        if (
          typeof command?.name !== "string" ||
          typeof command.code !== "string"
        )
          return ws.close(4000);
        name = command.name
          .replace(/[\p{Cc}\p{Cf}]/gu, "")
          .trim()
          .slice(0, 24);
        if (!name) return ws.close(4000);
        code = command.code;
        if (code === "") {
          do {
            code = Array.from(
              { length: 10 },
              () => alphabet[randomInt(alphabet.length)],
            ).join("");
          } while (rooms.has(code));
          rooms.set(code, new Map());
        } else if (code.length !== 10) return ws.close(4004, "Unknown room");
      }
      room = rooms.get(code);
      if (!room) return ws.close(4004, "Unknown room");
      if (room.size >= 6) return ws.close(4006, "Room full");
      const used = new Set(Array.from(room.values(), (p) => p.id));
      let id = 1;
      while (used.has(id)) id++;
      member = { id, name, mic: false };
      room.set(ws, member);
      clearTimeout(timeout);
      announce();
    });
  }
  const heartbeat = setInterval(() => {
    for (const peer of sockets.clients) {
      if (!peer.alive) peer.terminate();
      else if (peer.readyState === WebSocket.OPEN) {
        peer.alive = false;
        peer.ping();
      }
    }
  }, 20000);
  heartbeat.unref();
  server.on("close", () => {
    clearInterval(heartbeat);
    accounts.close();
    games.close();
    sockets.close();
  });
  return server;
}
module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, "0.0.0.0", () =>
    console.log("Chốn xin chào Play! listening on port", port),
  );
}
