const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const WebSocket = require("ws");
const { createServer } = require("../server.cjs");

async function fixture(t) {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const connections = [];
  t.after(async () => {
    connections.forEach((c) => c.terminate());
    await new Promise((resolve) => server.close(resolve));
  });
  async function open() {
    const ws = new WebSocket(origin.replace("http", "ws") + "/voice", {
      origin,
    });
    connections.push(ws);
    await once(ws, "open");
    return ws;
  }
  async function join(name, code = "") {
    const ws = await open();
    const update = once(ws, "message");
    ws.send(JSON.stringify({ name, code }));
    const [packet] = await update;
    return { ws, ...JSON.parse(packet) };
  }
  return { open, join, origin };
}

test(
  "voice relays only unmuted speakers to peers in their own room",
  { timeout: 5000 },
  async (t) => {
    const { join } = await fixture(t);
    const host = await join("An");
    const friend = await join("Linh", host.code);
    const separate = await join("Minh");
    assert.notEqual(host.code, separate.code);
    assert.equal(friend.members.length, 2);
    assert(friend.members.every((m) => !m.mic));
    const audio = [];
    for (const p of [host, friend, separate]) {
      p.ws.on("message", (data, binary) => {
        if (binary) audio.push([p.self, p.code, data]);
      });
    }
    const frame = Buffer.alloc(640, 12);
    const muted = Buffer.alloc(640, 5);
    const state = once(friend.ws, "message");
    host.ws.send(muted);
    host.ws.send(JSON.stringify({ mic: true }));
    assert.equal(JSON.parse((await state)[0]).members[0].mic, true);
    const received = once(friend.ws, "message");
    host.ws.send(Buffer.alloc(5));
    host.ws.send(frame);
    await received;
    const off = once(friend.ws, "message");
    host.ws.send(JSON.stringify({ mic: false }));
    host.ws.send(muted);
    await off;
    const left = once(friend.ws, "message");
    host.ws.close();
    const [notice] = await left;
    assert.deepEqual(
      JSON.parse(notice).members.map((m) => m.name),
      ["Linh"],
    );
    assert.deepEqual(audio, [
      [
        friend.self,
        host.code,
        Buffer.concat([Buffer.from([host.self]), frame]),
      ],
    ]);
  },
);

test(
  "room codes expire and rooms hold at most six devices",
  { timeout: 5000 },
  async (t) => {
    const { join, open } = await fixture(t);
    const host = await join("Host");
    const members = [host];
    for (let i = 1; i < 6; i++)
      members.push(await join("Guest " + i, host.code));
    const full = await open();
    full.send(JSON.stringify({ name: "Guest 7", code: host.code }));
    assert.equal((await once(full, "close"))[0], 4006);
    await Promise.all(
      members.map(async ({ ws }) => {
        const closed = once(ws, "close");
        ws.close();
        await closed;
      }),
    );
    const late = await open();
    late.send(JSON.stringify({ name: "Guest", code: host.code }));
    assert.equal((await once(late, "close"))[0], 4004);
  },
);

test("serves game assets and worklet without exposing server or Git files", async (t) => {
  const { origin } = await fixture(t);
  for (const file of [
    "/",
    "/voice-capture.js",
    "/assets/chonxinchao.webp",
    "/assets/three.module.min.js",
    "/assets/sfx/card-slide-1.wav",
  ]) {
    const res = await fetch(origin + file, { method: "HEAD" });
    assert.equal(res.status, 200);
  }
  for (const file of ["/.git/config", "/server.cjs", "/package.json"]) {
    assert.equal((await fetch(origin + file)).status, 404);
  }
});
