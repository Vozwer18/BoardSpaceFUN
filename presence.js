// The server owns expiry. Only input, never a render, poll, WebSocket ping or
// reconnection, can extend a session. Check again after a suspended tab wakes.
const presence = (() => {
  const idleMs = 30 * 60 * 1000;
  let deadline = 0,
    timer,
    pending,
    lastSent = 0,
    version = 0,
    checking = false,
    booted = false;
  function stop() {
    version++;
    checking = false;
    clearTimeout(timer);
    clearTimeout(pending);
    pending = null;
    deadline = lastSent = 0;
  }
  function watch(ms = idleMs) {
    deadline = Date.now() + ms;
    clearTimeout(timer);
    timer = setTimeout(check, ms + 50);
  }
  function guest(enabled, ms = idleMs) {
    if (account) return;
    if (!enabled) {
      stop();
      delete db.guestUntil;
      return;
    }
    watch(ms);
    db.guestUntil = String(deadline);
  }
  function changed() {
    db.loginChange = String(Date.now());
  }
  function expire() {
    stop();
    if (!account) {
      delete db.player;
      delete db.pic;
      delete db.guestUntil;
    }
    account = null;
    user = db.player || "";
    pic = Number(db.pic || -1);
    social.reset();
    home();
    online.notice(
      t(
        "Session expired. Sign in again.",
        "Phiên đã hết hạn. Hãy đăng nhập lại.",
      ),
    );
  }
  async function check(initial = false) {
    if (checking) return;
    const v = version;
    checking = true;
    const meta = {};
    try {
      if (!initial && !account && booted) {
        const until = Number(db.guestUntil);
        if (until && until <= Date.now()) expire();
        else if (until) watch(until - Date.now());
        return;
      }
      const current = await accountRequest("session", undefined, meta);
      if (v !== version) return;
      if (current) {
        if (account && current.id !== account.id) home();
        if (current.id !== account?.id) setAccount(current);
        watch(meta.ttl || idleMs);
      } else if (account) {
        expire();
        return;
      } else if (db.guestUntil && Number(db.guestUntil) <= Date.now()) {
        expire();
      } else if (user || db.guestUntil) {
        guest(
          true,
          db.guestUntil ? Number(db.guestUntil) - Date.now() : idleMs,
        );
      }
      if (!booted) online.restore(meta);
      booted = true;
    } catch {
      // A failed network request is not a rejection of the session.
      if (v !== version) return;
      if (!booted && !account) online.restore();
      if (account && deadline && deadline <= Date.now()) return expire();
      clearTimeout(timer);
      timer = setTimeout(() => check(true), 10000);
    } finally {
      if (v === version) checking = false;
    }
  }
  async function flush() {
    clearTimeout(pending);
    pending = null;
    if (deadline && Date.now() >= deadline) return check();
    lastSent = Date.now();
    const v = version;
    if (!account) {
      online.activity();
      if (user || online.active) guest(true);
      return;
    }
    try {
      await accountRequest("activity", {});
      if (v === version && account) watch();
    } catch (err) {
      if (v === version && err.message === "expired") expire();
    }
  }
  function input(e) {
    if (
      !e.isTrusted ||
      document.hidden ||
      (!account && !user && !online.active)
    )
      return;
    if (deadline && Date.now() >= deadline) return void check();
    if (Date.now() - lastSent >= 5000) flush();
    else pending ??= setTimeout(flush, 5000 - (Date.now() - lastSent));
  }
  for (const ev of [
    "pointerdown",
    "pointermove",
    "keydown",
    "wheel",
    "touchstart",
  ])
    document.addEventListener?.(ev, input, { capture: true, passive: true });
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) {
      if (pending) flush();
    } else if (booted) check();
  });
  window.addEventListener?.(
    "pagehide",
    () => {
      if (pending) flush();
    },
    { capture: true },
  );
  window.addEventListener?.("load", () => check(true));
  window.addEventListener?.("online", () => check(!booted));
  window.addEventListener?.("pageshow", async (e) => {
    if (!e.persisted) return;
    await check(true);
    online.reconnect();
  });
  window.addEventListener?.("storage", (e) => {
    if (e.key === "loginChange") check(true);
  });
  return { guest, stop, watch, expire, check, changed, idleMs };
})();
