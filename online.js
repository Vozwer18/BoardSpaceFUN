// The server owns the game. The browser only renders snapshots and submits
// a numbered choice from its own current prompt.
const online = (() => {
  const storageKey = "city.online",
    guestKey = "play.guestSeat";
  let room,
    auth,
    socket,
    oldSettings,
    retry,
    attempt = 0;
  const errors = {
    4014: L(
      "The host removed you from the table",
      "Chủ bàn đã mời bạn ra khỏi bàn",
    ),
    4013: L(
      "No matching table with a free seat. Try another filter or create one.",
      "Chưa có bàn trống phù hợp. Hãy đổi bộ lọc hoặc tạo bàn.",
    ),
    4010: L("Sign in to join a coin table", "Đăng nhập để vào bàn tính xu"),
    4011: L("Already at a coin table", "Bạn đang có ghế tại một bàn tính xu"),
    4012: L("Not enough coins for this stake", "Không đủ xu cho mức cược này"),
    funds: L(
      "A player no longer has the minimum balance",
      "Có người chơi không còn đủ xu vào bàn",
    ),
    4000: L("Invalid room details", "Thông tin phòng không hợp lệ"),
    4004: L("Room closed or seat expired", "Phòng đã đóng hoặc ghế đã hết hạn"),
    4005: L("Match already in progress", "Ván đấu đã bắt đầu"),
    4006: L("Room full", "Phòng đã đầy"),
    4009: L("This seat is open in another tab", "Ghế đang mở ở thẻ khác"),
    ready: L(
      "Wait for all players to be ready",
      "Chờ tất cả người chơi sẵn sàng",
    ),
    teams: L("Add an opponent to start", "Thêm đối thủ để bắt đầu"),
    invalid: L(
      "That choice is no longer available",
      "Lựa chọn này không còn hiệu lực",
    ),
    game: L(
      "Match interrupted. Back in the lobby.",
      "Ván đấu bị gián đoạn. Đã trở về sảnh.",
    ),
    offline: L(
      "Cannot connect to the game server",
      "Không kết nối được máy chủ trò chơi",
    ),
  };
  function settings() {
    return {
      count,
      map,
      teamSize,
      minutes,
      cash,
      bonus,
      festivalCount,
      wins: { ...winOptions },
    };
  }
  function apply(s) {
    ({ count, map, teamSize, minutes, cash, bonus, festivalCount } = s);
    Object.assign(winOptions, s.wins);
  }
  function read(storage, key) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }
  function setSaved(value) {
    try {
      if (value) {
        sessionStorage.setItem(storageKey, JSON.stringify(value));
        if (!value.playerId)
          localStorage.setItem(guestKey, JSON.stringify(value));
      } else {
        sessionStorage.removeItem(storageKey);
        if (auth?.token && read(localStorage, guestKey)?.token === auth.token)
          localStorage.removeItem(guestKey);
      }
    } catch {}
  }
  function activity() {
    if (room && auth && !auth.playerId && socket?.readyState === 1) {
      send("activity");
      auth.until = Date.now() + presence.idleMs;
      setSaved(auth);
    }
  }
  function send(type, fields = {}) {
    if (socket?.readyState !== 1) return;
    socket.send(JSON.stringify({ type, ...fields }));
  }
  function notice(text, sticky = false) {
    $("#networkNote")?.remove();
    if (!text) return;
    const note = document.createElement("div");
    note.id = "networkNote";
    note.role = "status";
    note.textContent = text;
    document.body.append(note);
    if (!sticky) setTimeout(() => note.remove(), 3500);
  }
  function leave() {
    if (!socket && !auth && !room) return;
    sam.clear();
    clearTimeout(retry);
    attempt = 0;
    send("leave");
    socket?.close();
    socket = null;
    setSaved(null);
    auth = null;
    room = null;
    notice("");
    voice.leave();
    if (oldSettings) apply(oldSettings);
    oldSettings = null;
    stopMatch();
    modal.close();
  }
  function fail(reason) {
    if (!auth && sam.active && document.querySelector("#samTables")) {
      socket = null;
      notice((errors[reason] || errors.offline)());
      sam.refreshTables();
      return;
    }
    const back = sam.active ? sam.menu : menu;
    leave();
    back();
    notice((errors[reason] || errors.offline)());
  }
  function connect(msg) {
    if (!/^https?:$/.test(location.protocol) || !window.WebSocket)
      return fail("offline");
    socket?.close();
    const ws = (socket = new WebSocket(
      new URL("/game", location.href).href.replace(/^http/, "ws"),
    ));
    const timeout = setTimeout(() => ws.close(), 8000);
    ws.onopen = () => ws.send(JSON.stringify(msg));
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      clearTimeout(timeout);
      const data = JSON.parse(event.data);
      switch (data.type) {
        case "welcome":
          oldSettings ??= settings();
          voice.leave();
          auth = {
            code: data.code,
            token: data.token,
            playerId: data.playerId,
            until: Date.now() + data.remaining,
          };
          if (!auth.playerId) presence.guest(true, data.remaining);
          setSaved(auth);
          attempt = 0;
          notice("");
          modal.close();
          break;
        case "room":
          room = data;
          sam.use(room.settings.game);
          if (!sam.active) apply(room.settings);
          if (!room.playing) lobby();
          else if (match?.remote) status();
          else if (sam.active) sam.sync(room);
          break;
        case "chat":
          tableChat.receive({ ...data, name: room?.seats[data.seat]?.name });
          break;
        case "tienlen":
        case "phom":
        case "sam":
          sam.update(data, room);
          break;
        case "state":
          update(data);
          break;
        case "hop": {
          if (!match?.remote || match.done) break;
          const p = match.players.find((a) => a.i === data.player);
          p.pos = data.to;
          match.motion = {
            p,
            from: match.tiles[data.from],
            to: match.tiles[data.to],
            duration: data.duration,
            start: performance.now(),
          };
          match.drawTokens();
          break;
        }
        case "effect":
          sfx.play(data.key);
          break;
        case "error":
          notice((errors[data.reason] || errors.invalid)());
          break;
      }
    };
    ws.onclose = (e) => {
      clearTimeout(timeout);
      if (socket !== ws) return;
      if (e.code === 4015) return presence.expire();
      if (e.code === 4009) {
        // A second tab must not erase the new owner's guest recovery key.
        const prompt = msg.passive && !room && !account;
        auth = null;
        home();
        if (prompt) offerTakeOver(msg);
        else notice(errors[4009]());
        return;
      }
      if (!auth || errors[e.code]) return fail(e.code);
      voice.leave();
      notice(
        t(
          "Reconnecting… Your seat is reserved.",
          "Đang kết nối lại… Ghế của bạn được giữ chỗ.",
        ),
        true,
      );
      retry = setTimeout(
        () => connect({ type: auth.token ? "resume" : "recover", ...auth }),
        Math.min(5000, 500 * 2 ** attempt++),
      );
    };
  }
  function joinTable(fields) {
    if (socket) return;
    sfx.enable();
    notice(t("Connecting…", "Đang kết nối…"), true);
    connect({
      ...fields,
      name: user.trim() || t("Guest", "Khách"),
      pic: pic < 0 ? mascot : pic,
      mascot,
    });
  }
  function enter(code = null, config = null) {
    const create = code === null;
    pop(
      create
        ? t("Create online room", "Tạo phòng online")
        : t("Join room", "Vào phòng"),
      '<form id="enterRoom"><label>' +
        t("Your name", "Tên của bạn") +
        '<input name="nickname" required maxlength="20" autocomplete="nickname" value="' +
        clean(user.trim() || t("Guest", "Khách")) +
        '"></label>' +
        (config
          ? "<p>" + sam.summary(config) + "</p>"
          : create
            ? "<p>" +
              maps()[map] +
              " · " +
              count +
              t(" seats · ", " ghế · ") +
              teamLabel(teamSize) +
              " · " +
              minutes +
              t(" min", " phút") +
              "</p>"
            : "<label>" +
              t("Room code", "Mã phòng") +
              '<input required name="code" maxlength="11" placeholder="ABCD-2345" autocomplete="off" value="' +
              clean(code) +
              '"></label>') +
        '<button class="green">' +
        (create ? t("Create room", "Tạo phòng") : t("Join room", "Vào phòng")) +
        "</button></form>",
    );
    const form = $("#enterRoom");
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = form.elements.nickname.value.trim();
      if (!name) return form.elements.nickname.focus();
      const id = create
        ? ""
        : form.elements.code.value.toUpperCase().replace(/[\s-]/g, "");
      if (!create && !/^[A-HJ-NP-Z2-9]{8}$/.test(id)) {
        form.elements.code.setCustomValidity(
          t("Enter 8 characters", "Nhập đủ 8 ký tự"),
        );
        form.elements.code.reportValidity();
        form.elements.code.oninput = () =>
          form.elements.code.setCustomValidity("");
        return;
      }
      sfx.enable();
      modal.close();
      notice(t("Connecting…", "Đang kết nối…"), true);
      connect({
        type: create ? "create" : "join",
        name,
        pic: pic < 0 ? mascot : pic,
        mascot,
        code: id,
        settings: config || settings(),
      });
    };
  }
  function link() {
    return location.origin + location.pathname + "#room=" + room.code;
  }
  async function copyCode() {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      notice(t("Room code copied", "Đã sao chép mã phòng"));
    } catch {
      pop(
        t("Room code", "Mã phòng"),
        '<input id="roomCodeField" readonly value="' + room.code + '">',
      );
      $("#roomCodeField").select();
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      notice(t("Invite link copied", "Đã sao chép liên kết mời"));
    } catch {
      pop(
        t("Invite link", "Liên kết mời"),
        '<input readonly id="shareRoom" value="' + clean(link()) + '">',
      );
      $("#shareRoom").select();
    }
  }
  function lobby() {
    if (!room) return;
    boardView.exit();
    if (match) {
      stopMatch();
      modal.close();
    }
    sam.clear();
    const { teamSize, count } = room.settings;
    const cardRoom = sam.use(room.settings.game);
    screenView = lobby;
    header(true);
    main.className = cardRoom
      ? "samWorld" + (room.settings.game === "tienlen" ? " tlWorld" : "")
      : "world";
    const host = room.host === room.self,
      me = room.seats[room.self];
    const groups = new Set();
    room.seats.forEach((p, i) => {
      if (p) groups.add(Math.floor(i / teamSize));
    });
    const ready = room.seats.every(
      (p, i) => !p || p.bot || (p.connected && (p.ready || room.host === i)),
    );
    const code = room.code.slice(0, 4) + "-" + room.code.slice(4);
    const slots = room.seats
      .map((p, i) => {
        const you = room.self === i;
        const tag =
          teamSize > 1
            ? teamName({ team: Math.floor(i / teamSize) })
            : t("Seat ", "Ghế ") + (i + 1);
        const tools =
          host && (!p || p.bot)
            ? btn(
                (p ? "− " : "+ ") + t("Bot", "Máy"),
                "online.bot(" + i + ")",
                "botBtn",
              )
            : "";
        return (
          '<section class="netSeat ' +
          (p ? "" : "vacant") +
          '" style="--seat:' +
          colors[i] +
          '"><div class="netStrip">' +
          tag +
          "</div>" +
          (p
            ? (cardRoom && !you
                ? btn(face(p.pic), "online.profile(" + i + ")", "seatProfile")
                : face(p.pic)) +
              "<strong>" +
              clean(p.name) +
              (you ? t(" · You", " · Bạn") : "") +
              '</strong><small class="' +
              (p.connected && (p.ready || room.host === i) ? "ok" : "waiting") +
              '">' +
              (!p.connected
                ? t("Reconnecting…", "Mất kết nối…")
                : room.host === i
                  ? t("Host", "Chủ phòng")
                  : p.bot
                    ? t("Bot ready", "Máy sẵn sàng")
                    : p.ready
                      ? t("Ready", "Sẵn sàng")
                      : t("Waiting", "Đang chờ")) +
              "</small>" +
              (you && !cardRoom
                ? btn(
                    face(p.mascot) + t("Mascot", "Linh vật"),
                    "selectMascot()",
                    "netMascot",
                  )
                : tools)
            : '<div class="openSlot">' +
              icon("users-round") +
              "</div>" +
              btn(t("Take seat", "Đổi chỗ"), "online.move(" + i + ")") +
              tools) +
          "</section>"
        );
      })
      .join("");
    main.innerHTML =
      '<section class="panel netPanel"><div class="netSummary"><div><strong>' +
      (cardRoom ? sam.title() : maps()[map]) +
      "</strong><small>" +
      room.seats.filter(Boolean).length +
      "/" +
      count +
      t(" players · ", " người · ") +
      (cardRoom
        ? sam.summary(room.settings) +
          (room.settings.game === "phom"
            ? " · Ù khan " +
              (room.settings.enableUKhan ? "✓" : "×") +
              " · " +
              t("Liability", "Đền chốt") +
              " " +
              (room.settings.enableDenChot ? "✓" : "×")
            : "") +
          " · " +
          (room.settings.listed
            ? t("Public", "Công khai")
            : t("Private", "Riêng tư"))
        : teamLabel(teamSize) + " · " + minutes + t(" min", " phút")) +
      "</small></div>" +
      btn(
        "<span>" + t("Room ", "Phòng ") + code + "</span>" + icon("copy"),
        "online.copyCode()",
        "roomCode",
      ) +
      btn(icon("share-2") + t("Invite", "Mời bạn"), "social.open()", "green") +
      "</div>" +
      '<div class="netSeats size' +
      count +
      '">' +
      slots +
      "</div>" +
      '<div class="netFooter">' +
      btn(t("Leave", "Rời phòng"), cardRoom ? "sam.menu()" : "menu()") +
      (cardRoom
        ? btn(t("Voice chat", "Trò chuyện thoại"), "voice.open()", "samVoice")
        : "") +
      btn(
        icon("settings") + t("Game settings", "Luật phòng"),
        cardRoom ? "sam.rules()" : "online.rules()",
      ) +
      (host
        ? '<button class="green startOnline" onclick="online.start()" ' +
          (!ready || groups.size < 2 ? "disabled" : "") +
          ">" +
          t("Start game", "Bắt đầu") +
          "</button>"
        : btn(
            me.ready ? t("Not ready", "Hủy sẵn sàng") : t("Ready", "Sẵn sàng"),
            "online.ready()",
            "green readyOnline",
          )) +
      '</div><small class="netHint">' +
      (cardRoom && groups.size < 2
        ? t(
            "Start with at least 2 players or bots.",
            "Cần ít nhất 2 người. Chủ bàn có thể thêm máy.",
          )
        : host && groups.size < 2
          ? errors.teams()
          : host && !ready
            ? errors.ready()
            : t(
                "Use the headphones to join this room’s voice chat.",
                "Nhấn tai nghe để trò chuyện trong phòng này.",
              )) +
      "</small></section>";
  }
  function showRules() {
    rules();
    if (room.self !== room.host) {
      modal
        .querySelectorAll("input,button.green")
        .forEach((el) => (el.disabled = true));
    }
  }
  function choose(id) {
    mascot = id;
    modal.close();
    send("mascot", { mascot });
  }
  function save() {
    send("rules", { settings: settings() });
    modal.close();
  }
  function status() {
    if (!room || !match) return;
    if (match.done) return match.results();
    for (const p of match.players) p.disconnected = !room.seats[p.i]?.connected;
    for (const p of match.players)
      $(".score.seat" + p.i)?.classList.toggle("disconnected", p.disconnected);
  }
  const local = (pair) => () => pair[vi ? 1 : 0];
  function update(data) {
    if (!room) return;
    const fresh = match?.remote !== data.id;
    if (fresh) {
      stopMatch();
      modal.close();
      screenView = null;
      header(true);
      sfx.enable();
      main.className = "world playing";
      match = new Match(data.players);
      match.remote = data.id;
      match.me = room.self;
      match.resume = () => {
        if (match.players.some((p) => p.i === room.self && p.afk))
          send("control");
      };
    }
    const g = match;
    if (g.done) return;
    const wasRolling = g.rolling;
    for (const key of [
      "turn",
      "round",
      "dice",
      "rolling",
      "hasRolled",
      "rollTime",
      "wind",
      "drawing",
      "impact",
      "destination",
      "mult",
      "stock",
      "wins",
    ])
      g[key] = data[key];
    if (g.impact?.duration) g.impact.start = Date.now() - g.impact.elapsed;
    g.motion = null;
    g.end = Date.now() + data.remaining;
    g.deadline = data.deadline === null ? null : Date.now() + data.deadline;
    g.players = data.players.map((p) => ({
      ...p,
      name: () => p.name,
      disconnected: !room.seats[p.i]?.connected,
    }));
    const playerAt = (i) => g.players.find((p) => p.i === i);
    data.tiles.forEach((tile, i) =>
      Object.assign(g.tiles[i], tile, {
        owner: playerAt(tile.owner) || null,
        cursedBy: playerAt(tile.cursedBy) || null,
      }),
    );
    g.event = g.tiles[data.event] || null;
    g.festivals = g.tiles.filter((c) => c.festival);
    g.logs = data.logs.map(([round, pair]) =>
      Object.assign(local(pair), { round }),
    );
    g.bulletin = data.bulletin
      ? {
          kind: data.bulletin.kind,
          title: local(data.bulletin.title),
          lines: data.bulletin.lines.map(local),
        }
      : null;
    g.card = data.card ? local(data.card) : null;
    g.notice = data.notice
      ? {
          text: local(data.notice.text),
          until: Date.now() + data.notice.duration,
        }
      : null;
    g.question = g.answer = g.aid = g.loanAmount = null;
    const q = data.question;
    g.waitFor = q ? playerAt(q.player) : null;
    if (q?.player === room.self) {
      const f = q.form;
      const form = !f
        ? null
        : f.type === "bid"
          ? { ...f, lot: g.tiles[f.lot], high: playerAt(f.high), input: "" }
          : {
              ...f,
              lots: f.lots.map((i) => g.tiles[i]),
              selected: new Set(f.selected.map((i) => g.tiles[i])),
            };
      g.question = {
        p: g.waitFor,
        title: local(q.title),
        choices: q.choices.map(([pair, v]) => [local(pair), v]),
        form,
      };
      g.aid = q.aid;
      g.loanAmount = q.loan;
      g.answer = (index) =>
        send("answer", {
          id: data.id,
          serial: q.serial,
          index,
          amount:
            f?.type === "bid" ? Number(form.input) : (g.aid ?? g.loanAmount),
          lots:
            f?.type === "sale" || f?.type === "element"
              ? Array.from(form.selected, (c) => c.i)
              : undefined,
        });
    }
    if (data.result)
      return g.finish(playerAt(data.result.winner), data.result.reason);
    g.paint();
    if (g.rolling && !wasRolling) g.awaitDice();
  }
  function exit() {
    if (
      !room?.playing ||
      match?.done ||
      sam.done ||
      room.seats[room.self]?.watching
    )
      return home();
    pop(
      t("Leave match?", "Rời ván chơi?"),
      "<p>" +
        t("A bot will take your seat.", "Máy sẽ tiếp quản ghế của bạn.") +
        "</p>" +
        btn(t("Stay", "Ở lại"), "modal.close()") +
        " " +
        btn(t("Leave", "Rời ván"), "home()", "green"),
    );
  }
  function restore(meta = {}) {
    if (online.active || $("#voicePanel")?.open) return;
    const code = location.hash.match(/^#room=([A-HJ-NP-Z2-9]{8})$/i)?.[1];
    if (code)
      history.replaceState(null, "", location.pathname + location.search);
    const tab = read(sessionStorage, storageKey);
    const guest = read(localStorage, guestKey);
    let saved = tab,
      passive = false;
    if (account) {
      if (saved?.playerId !== account.id) saved = null;
      if (meta.resume) saved = { code: meta.resume, playerId: account.id };
    } else {
      if (saved?.playerId || saved?.until <= Date.now()) saved = null;
      if (!saved && guest?.until > Date.now()) {
        saved = guest;
        passive = true;
      }
    }
    if (saved?.code && (saved.token || saved.playerId)) {
      auth = saved;
      notice(t("Rejoining your room…", "Đang trở lại phòng…"), true);
      connect({ type: saved.token ? "resume" : "recover", ...saved, passive });
    } else if (meta.active && account) {
      offerTakeOver({ code: meta.active, playerId: account.id });
    } else if (code) {
      menu();
      enter(code);
    }
  }
  let takeoverSeat;
  function offerTakeOver(seat) {
    takeoverSeat = seat;
    pop(
      t("Your room is still open", "Bạn vẫn đang ở trong phòng"),
      "<p>" +
        t(
          "Continue here and disconnect the other tab?",
          "Tiếp tục ở đây và ngắt kết nối tab cũ?",
        ) +
        "</p>" +
        btn(t("Cancel", "Hủy"), "modal.close()") +
        " " +
        btn(t("Return to table", "Trở lại bàn"), "online.takeOver()", "green"),
    );
  }
  function takeOver() {
    const seat = takeoverSeat;
    takeoverSeat = null;
    modal.close();
    if (!seat || seat.playerId !== account?.id || online.active) return;
    if (seat.playerId) return restore({ resume: seat.code });
    const guest = read(localStorage, guestKey);
    if (!guest || guest.token !== seat.token || guest.until <= Date.now())
      return;
    auth = guest;
    connect({ type: "resume", ...guest, passive: false });
  }
  function reconnect() {
    if (auth && !socket)
      connect({ type: auth.token ? "resume" : "recover", ...auth });
  }
  window.addEventListener?.("pagehide", () => {
    if (socket) {
      const ws = socket;
      socket = null;
      ws.close();
    }
    clearTimeout(retry);
  });

  return {
    restore,
    takeOver,
    activity,
    reconnect,
    enter,
    joinTable,
    copyCode,
    notice,
    chat: (fields) => send("chat", fields),
    play: (fields) => send("answer", fields),
    get code() {
      return room?.code;
    },
    leave,
    exit,
    copy,
    link,
    choose,
    save,
    rules: showRules,
    get active() {
      return !!room || !!socket || !!auth;
    },
    get host() {
      return room?.host === room?.self;
    },
    get audio() {
      return room ? { game: auth.code, token: auth.token } : null;
    },
    profile(i) {
      const p = room?.seats[i];
      if (!p) return;
      const coins =
        p.balance == null
          ? p.bot
            ? t("Bot", "Máy")
            : t("Guest", "Khách")
          : coinAmount(p.balance) + t(" coins", " xu");
      const kick = room.host === room.self && !p.bot && room.self !== i;
      pop(
        clean(p.name),
        face(p.pic) +
          "<p>" +
          coins +
          "</p>" +
          (p.kicked
            ? t("Leaving after this hand", "Rời bàn sau ván này")
            : kick
              ? btn(
                  room.playing && !sam.done
                    ? t("Remove after hand", "Mời ra sau ván")
                    : t("Remove", "Mời ra khỏi bàn"),
                  "online.kick(" + i + ");modal.close()",
                  "green",
                )
              : ""),
      );
    },
    bot: (slot) => send("bot", { slot }),
    move: (slot) => send("move", { slot }),
    ready: (id) => send("ready", { id }),
    kick: (slot) => send("kick", { slot }),
    start: () => send("start"),
    again: () => send("again"),
  };
})();
