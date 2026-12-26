const sam = (() => {
  let game = "sam";
  const phom = () => game === "phom";
  function use(kind) {
    active = ["sam", "phom"].includes(kind);
    if (active) game = kind;
    return active;
  }
  const title = () => (phom() ? "Phỏm" : "Sâm lốc");
  let state,
    room,
    clock,
    end,
    nextAt,
    selection = [],
    active = false;
  const ranks = "3 4 5 6 7 8 9 10 J Q K A 2".split(" ");
  const name = (i) =>
    clean(
      state.players.find((p) => p.i === i)?.name ||
        room.seats[i]?.name ||
        t("Player ", "Người chơi ") + (i + 1),
    );
  const summary = (s) =>
    (s.practice ? t("Practice", "Chơi thử") : t("Coin table", "Bàn tính xu")) +
    " · " +
    coinAmount(s.stake) +
    (s.game === "phom" ? t(" coins", " xu") : t(" coins/card", " xu/lá"));
  const card = (id, clickable = false, decorative = false) => {
    const tag = decorative ? "span" : "button";
    const suit = "♠♣♦♥"[id % 4],
      v = ranks[samRules.rank(id)];

    return `<${tag} class="playingCard ${id % 4 >= 2 ? "red" : ""}" aria-label="${v + suit}" ${clickable ? 'data-card="' + id + '" onclick="sam.toggle(' + id + ')"' : 'tabindex="-1"'}>${cardFace(v, suit, "cat")}</${tag}>`;
  };
  const fan = () =>
    '<span class="samFan">' +
    [35, 37, 42, 47].map((c) => card(c, false, true)).join("") +
    "</span>";
  const cover = () => '<span class="cover samCover">' + fan() + "</span>";
  let pollTables, tableRequest;
  function directory() {
    return `<div class="samBrowse">
     <h2>${icon("users-round")}${t("Public tables", "Danh sách bàn")} <span id="tableTotal"></span></h2>
     <div class="samFilters">
      <select id="seatFilter" aria-label="${t("Table size", "Số ghế")}">
       ${
         phom()
           ? `<option value="0">${t("All sizes", "Tất cả bàn")}</option>` +
             [2, 3, 4]
               .map(
                 (n) =>
                   `<option value="${n}">${n} ${t("seats", "người")}</option>`,
               )
               .join("")
           : `       <option value="0">${t("All sizes", "Tất cả bàn")}</option>
       <option value="4">4 ${t("seats", "người")}</option>
       <option value="5">5 ${t("seats", "người")}</option>
`
       }
      </select>
      <select id="tableMode" aria-label="${t("Mode", "Chế độ")}">
       <option value="practice">${t("Practice", "Chơi thử")}</option>
       <option value="coins" ${account ? "selected" : ""}>${t("Coins", "Tính xu")}</option>
      </select>
      ${btn(icon("zap") + t("Quick join", "Vào nhanh"), "sam.quick()", "samGold")}
     </div>
     <small>${phom() ? t("Quick join picks the lowest eligible open Phỏm table.", "Vào nhanh chọn bàn Phỏm còn ghế có mức cược phù hợp thấp nhất.") : t("Quick join picks the lowest eligible open table. Watch reserves a seat for the next hand.", "Vào nhanh chọn mức cược phù hợp thấp nhất. Bấm Xem để giữ ghế và chơi từ ván sau.")}</small>
     <div class="tableHead"><span>${t("Room code", "Mã phòng")}</span><span>${t("Players", "Người")}</span><span>${phom() ? t("Stake", "Cược") : t("Coins/card", "Xu/lá")}</span><span></span></div>
     <div id="samTables" aria-live="polite">${t("Loading…", "Đang tải…")}</div>
     <div class="samByCode">${btn(icon("door-open") + t("Join with code", "Vào bằng mã phòng"), "online.enter('')")}${btn(t("Refresh", "Làm mới"), "sam.refreshTables()")}</div>
    </div>`;
  }
  function filter() {
    return {
      count: Number($("#seatFilter").value),
      practice: $("#tableMode").value === "practice",
    };
  }
  function quick() {
    const f = filter();
    if (!account && !f.practice)
      return online.notice(
        t("Sign in to play for coins", "Hãy đăng nhập để chơi tính xu"),
      );
    online.joinTable({ type: "quick", game, ...f });
  }
  async function refreshTables() {
    const list = $("#samTables");
    if (!list) return;
    tableRequest?.abort();
    const controller = (tableRequest = new AbortController());
    try {
      const response = await fetch("/api/" + game + "/tables", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const rows = await response.json();
      if (!list.isConnected || controller.signal.aborted) return;
      const f = filter();
      const visible = rows.filter(
        (s) => s.practice === f.practice && (!f.count || f.count === s.count),
      );
      $("#tableTotal").textContent = visible.length;
      const content =
        visible
          .map((s) => {
            const blocked =
              s.count === s.occupied
                ? t("Full", "Đã đầy")
                : !s.practice && !account
                  ? t("Sign in", "Cần đăng nhập")
                  : !s.practice &&
                      social.balance < samRules.minimum(s.count, s.stake)
                    ? t("Low balance", "Thiếu xu")
                    : "";
            return `<div class="tableItem"><strong>${s.code.slice(0, 4)}-${s.code.slice(4)}</strong><span>${s.occupied}/${s.count}${s.bots ? "<small>" + s.bots + t(" bots", " máy") + "</small>" : ""}</span><span>${coinAmount(s.stake)}</span>${blocked ? "<small>" + blocked + "</small>" : btn(s.playing ? t("Watch", "Xem") : t("Join", "Vào"), "online.joinTable({type:'join',code:'" + s.code + "'})", "green")}</div>`;
          })
          .join("") ||
        `<div class="noTables">${icon("spade")}<strong>${t("No tables yet", "Chưa có bàn phù hợp")}</strong>${t("Change the filters or start a new table.", "Đổi bộ lọc hoặc tạo bàn mới để mời bạn bè.")}</div>`;
      if (list.dataset.last !== content) {
        list.innerHTML = content;
        list.dataset.last = content;
      }
    } catch {
      if (!controller.signal.aborted) {
        delete list.dataset.last;
        list.textContent = t(
          "Unable to load tables. Try Refresh.",
          "Không tải được danh sách bàn. Hãy bấm Làm mới.",
        );
        $("#tableTotal").textContent = "";
      }
    }
  }

  function clear() {
    clearInterval(pollTables);
    tableRequest?.abort();
    clearInterval(clock);
    state = room = null;
    selection = [];
    active = false;
  }
  function menu(kind = game) {
    boardView.exit();
    online.leave();
    clear();
    use(kind);
    screenView = menu;
    modal.close();
    sfx.enable();
    header(true);
    main.className = "samWorld" + (phom() ? " phomWorld" : "");
    main.innerHTML = `<div class="samSetup panel"><div class="samWelcome">${phom() ? phomView.fan() : fan()}<h1>${title()}</h1><div>${phom() ? t("2–4 players · Draw to the last card", "2–4 người · Chơi đến hết nọc") : t("52 cards · 10 per player", "52 lá · 10 lá mỗi người")}</div>
 ${account ? '<div class="samPurse"><span class="coin">★</span><span data-wallet>' + coinAmount(social.balance || 0) + "</span> " + t("coins", "xu") + "</div>" : ""}
 ${btn(t("How to play", "Luật chơi"), "sam.rules()")}
 </div><form id="samCreate">
 <h2>${t("Create table", "Tạo bàn")}</h2>
 <div class="samChoice">${(phom() ? [2, 3, 4] : [4, 5]).map((n) => '<label><input type="radio" name="seats" value="' + n + '" ' + (n === 4 ? "checked" : "") + "><span>" + icon("users-round") + n + t(" seats", " người") + "</span></label>").join("")}</div>
 ${phom() ? `<label class="practiceCheck"><input type="checkbox" name="enableUKhan" checked> Ù khan</label><label class="practiceCheck"><input type="checkbox" name="enableDenChot" checked> ${t("Final discard liability", "Đền chốt")}</label>` : ""}
 <label>${phom() ? t("Base stake", "Cược cơ bản") : t("Coins per card", "Mức cược mỗi lá")}<input type="number" min="10" max="50000" step="1" required name="stake" value="50"></label>
 <div class="samBets">${[10, 100, 1000, 50000].map((n) => '<button type="button" data-bet="' + n + '">' + coinAmount(n) + "</button>").join("")}</div>
 <small id="requiredCoins"></small>
 ${account ? '<label class="practiceCheck"><input type="checkbox" name="practice"> ' + t("Practice · no wallet changes", "Chơi thử · không thay đổi số dư") + "</label>" : "<small>" + t("Guest practice · sign in for coin tables", "Khách chơi thử · đăng nhập để chơi tính xu") + "</small>"}
 <label class="practiceCheck"><input type="checkbox" name="listed" checked> ${t("Show in public tables", "Hiển thị trong danh sách bàn")}</label>
 <button class="green">${t("Create table", "Tạo bàn")}</button>
 </form>${directory()}</div>`;
    const form = $("#samCreate"),
      fields = form.elements;
    const config = () => ({
      game,
      ...(phom()
        ? {
            enableUKhan: fields.enableUKhan.checked,
            enableDenChot: fields.enableDenChot.checked,
          }
        : {}),
      count: +fields.seats.value,
      stake: +fields.stake.value,
      listed: fields.listed.checked,
      practice: !account || !!fields.practice?.checked,
    });
    function refresh() {
      const s = config(),
        min = samRules.minimum(s.count, s.stake);
      $("#requiredCoins").textContent = s.practice
        ? phom()
          ? t("Practice · No coins charged", "Chơi thử · Không trừ xu")
          : t(
              "10 – 50,000 coins/card · Practice",
              "10 – 50.000 xu/lá · Chơi thử",
            )
        : t("10 – 50,000 · Minimum balance ", "10 – 50.000 · Cần tối thiểu ") +
          coinAmount(min) +
          t(" coins", " xu");
    }
    form.oninput = refresh;
    form.querySelectorAll("[data-bet]").forEach(
      (b) =>
        (b.onclick = () => {
          fields.stake.value = b.dataset.bet;
          refresh();
        }),
    );
    refresh();
    social.refresh();
    $("#seatFilter").onchange = $("#tableMode").onchange = refreshTables;
    refreshTables();
    pollTables = setInterval(() => {
      if (!document.hidden) refreshTables();
    }, 4000);
    form.onsubmit = (e) => {
      e.preventDefault();
      const s = config();
      if (!s.practice && social.balance < samRules.minimum(s.count, s.stake))
        return online.notice(
          t(
            "Not enough coins. Lower the stake or try practice.",
            "Không đủ xu. Hãy giảm cược hoặc chơi thử.",
          ),
        );
      online.enter(null, s);
    };
  }
  function rules() {
    if (phom()) return phomView.rules();
    pop(
      t("How to play", "Luật Sâm lốc"),
      '<div class="samRules">' +
        [
          t(
            "Each player gets 10 cards. Play a single, pair, triple, four of a kind or a run of at least three. Beat the same shape and length by rank. Suits are equal.",
            "Mỗi người nhận 10 lá. Đánh lẻ, đôi, bộ ba, tứ quý hoặc sảnh từ 3 lá. Chặn bằng bộ cùng loại, cùng độ dài và cao hơn. Không so chất.",
          ),
          t(
            "3 is lowest, 2 is highest. Runs may start with A–2–3… or 2–3–4… and rank highest ending in A. No K–A–2. Pass to sit out until the next lead.",
            "3 nhỏ nhất, 2 lớn nhất. Sảnh có thể bắt đầu bằng A–2–3… hoặc 2–3–4… Sảnh kết thúc bằng A lớn nhất. Không có K–A–2. Bỏ lượt thì chờ vòng đánh mới.",
          ),
          t(
            "First to empty their hand wins. Each remaining card costs 1×, each 2 costs 5×. A full hand costs 15× in total.",
            "Hết bài trước là thắng. Mỗi lá còn lại tính ×1, mỗi heo ×5. Cháy cả 10 lá tính tổng ×15.",
          ),
          t(
            "Declare Sâm to lead. Each opponent pays 20× if nobody beats you. The first blocker instead collects 20× per opponent from the caller.",
            "Báo Sâm để đi trước. Thành công thu ×20 mỗi người. Người đầu tiên chặn được nhận từ người báo ×20 nhân số đối thủ.",
          ),
          t(
            "Four of a kind cuts a 2 for 8×. Higher quads collect 10×, 15×, 20×, then 5× more each time from the previous player.",
            "Tứ quý chặt heo thu ×8. Tứ quý lớn hơn thu lần lượt ×10, ×15, ×20, rồi mỗi lần tăng ×5 từ người vừa đánh.",
          ),
          t(
            "Instant win (0.5% per deal) pays 20× each. Qualifying hands include four 2s, five pairs, three triples, a 10-card run or one color.",
            "Thắng trắng (0,5% mỗi ván) thu ×20 mỗi người. Điều kiện là tứ quý heo, 5 đôi, 3 bộ ba, sảnh 10 lá hoặc đồng màu.",
          ),
          t(
            "You have 15 seconds per turn. A bot plays on timeout or after leaving. Entry requires 20×. Losses are capped at your opening balance and split proportionally. The winner leads next. New hand in 7s or when everyone is ready.",
            "Mỗi lượt có 15 giây. Máy đánh thay khi hết giờ hoặc rời ván. Vào bàn cần ×20. Đền tối đa số dư đầu ván, chia theo tỷ lệ. Người thắng đi trước. Ván mới bắt đầu sau 7 giây hoặc khi tất cả sẵn sàng.",
          ),
        ]
          .map((x) => "<p>" + x + "</p>")
          .join("") +
        "</div>",
    );
  }
  function update(data, r) {
    const fresh = data.id !== state?.id;
    if (fresh) {
      clear();
      active = true;
      modal.close();
      header(true);
      sfx.play("start");
    } else if (phom() && data.serial !== state.serial && !data.result)
      sfx.play(data.event.action === "EAT" ? "purchase" : "card");
    else if (data.pile?.length && state.leader !== data.leader)
      sfx.play(data.chain ? "purchase" : "card");
    if (data.phase === "done" && state?.phase !== "done") {
      modal.close();
      const me = data.players.find((p) => p.i === r.self);
      if (me && !r.seats[r.self].watching) {
        sfx.play(data.result.winner === r.self ? "win" : "loss");
        if (me.delta && !r.settings.practice)
          sfx.play(me.delta > 0 ? "coins" : "debit");
      }
      social.refresh();
    }
    if (data.serial !== state?.serial) selection = [];
    if (
      (phom()
        ? !data.result && (fresh || data.turn !== state.turn)
        : data.phase === "play") &&
      data.turn === r.self &&
      data.serial !== state?.serial
    )
      sfx.play("ting");
    state = data;
    room = r;
    nextAt = Date.now() + (r.nextIn ?? 0);
    screenView = render;
    end = Date.now() + data.remaining;
    clearInterval(clock);
    render();
    clock = setInterval(tick, 250);
  }
  function tick() {
    const next = $("#nextHand");
    if (next)
      next.textContent =
        Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)) + "s";
    const el = $("#samTime");
    if (el)
      el.textContent = Math.max(0, Math.ceil((end - Date.now()) / 1000)) + "s";
  }
  const grouped = { sam: false, phom: false };
  function sortButton() {
    if (state.result || !mine()?.hand?.length) return "";
    const title = grouped[game]
      ? t("Sort low to high", "Xếp từ bé đến lớn")
      : phom()
        ? t("Melds, near melds, singles", "Phỏm, cạ, bài rác")
        : t("Runs and sets, pairs, singles", "Bộ, đôi, bài lẻ");
    return `<button class="sortHand" aria-pressed="${grouped[game]}" title="${title}" onclick="sam.sortHand()"><span aria-hidden="true">${grouped[game] ? "↑" : "▤"}</span> ${t("Sort", "Xếp bài")}</button>`;
  }
  // Reorder existing buttons on click to preserve selections, focus and timers.
  function orderHand() {
    const el = main.querySelector(".samHand");
    if (!el || state.result || !mine()?.hand?.length) return;
    const nodes = new Map(
      Array.from(el.querySelectorAll("[data-card]"), (b) => [
        +b.dataset.card,
        b,
      ]),
    );
    const sets = grouped[game]
      ? handSort.groups(mine().hand, phom() ? state.sortMelds || [] : null)
      : [[...mine().hand].sort((a, b) => a - b)];
    sets.forEach((set, i) =>
      set.forEach((c, j) => {
        const node = nodes.get(c);
        node.classList.toggle("groupStart", i > 0 && j === 0);
        el.append(node);
      }),
    );
  }
  const mine = () => state.players.find((p) => p.i === room.self);
  function toggle(c) {
    if (phom()) {
      phomView.select(c);
      return;
    }
    selection = selection.includes(c)
      ? selection.filter((a) => a !== c)
      : selection.concat(c);
    highlight();
  }
  function hint() {
    selection = samRules.hint(mine().hand, state.pile) || [];
    highlight();
    if (!selection.length)
      online.notice(
        t("No higher play. Pass this turn.", "Không có bộ chặn. Hãy bỏ lượt."),
      );
  }
  function highlight() {
    main
      .querySelectorAll("[data-card]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", selection.includes(+el.dataset.card)),
      );
    if ($("#playSam"))
      $("#playSam").disabled = !samRules.beats(selection, state.pile);
  }
  function send(action) {
    online.play({
      id: state.id,
      serial: state.serial,
      action,
      cards: selection,
    });
  }
  function actions() {
    if (!mine())
      return t(
        "Watching · You join next hand",
        "Đang xem · Bạn sẽ chơi từ ván sau",
      );
    if (state.phase === "declare")
      return state.declined.includes(room.self)
        ? t("Waiting for declarations…", "Đang chờ báo Sâm…")
        : btn(t("Skip", "Không báo"), "sam.send('skip')") +
            btn(t("Declare Sâm", "Báo Sâm"), "sam.send('declare')", "samGold");
    if (state.turn !== room.self)
      return t("Waiting for ", "Đang chờ ") + name(state.turn);
    return (
      btn(t("Hint", "Gợi ý"), "sam.hint()") +
      (state.pile.length ? btn(t("Pass", "Bỏ lượt"), "sam.send('pass')") : "") +
      `<button class="samGold" id="playSam" onclick="sam.send('play')">${t("Play", "Đánh bài")}</button>`
    );
  }
  function opponent(p, position) {
    const { i, count } = p;
    const status =
      state.caller === i
        ? t("Declared", "Báo Sâm")
        : state.passed.includes(i)
          ? t("Passed", "Bỏ lượt")
          : count + t(" cards", " lá");
    return `<button data-chat-seat="${i}" onclick="online.profile(${i})" class="samOpponent ${position} ${state.phase === "play" && state.turn === i ? "onTurn" : ""}">${face(room.seats[i]?.pic ?? -1)}<strong>${name(i)}</strong><small>${status}</small><div class="samBacks" aria-hidden="true">${Array.from({ length: count }, (_, j) => '<span style="--j:' + (j - (count - 1) / 2) + '"></span>').join("")}</div></button>`;
  }
  function report() {
    const { result, transfers, players, phase } = state;
    const seat = room.seats[room.self];
    const short =
      !room.settings.practice &&
      seat.balance < samRules.minimum(room.settings.count, room.settings.stake);
    const reasons = {
      ...phomView.reasons(),
      sam: t("Successful Sâm", "Báo Sâm thành công"),
      caught: t("Sâm blocked", "Bắt Sâm"),
      white: t("Instant win", "Thắng trắng"),
      cut: t("Cut", "Chặt"),
      burn: t("Full hand", "Cháy bài"),
      out: t("Out of cards", "Hết bài"),
    };
    const patterns = {
      twos: t("Four 2s", "Tứ quý heo"),
      pairs: t("Five pairs", "5 đôi"),
      triples: t("Three triples", "3 bộ ba"),
      color: t("One color", "Đồng màu"),
      straight: t("10-card run", "Sảnh 10 lá"),
    };
    return `<div class="panel samReport">${phom() ? `<div class="winnerBand"><h1>${t("RESULTS", "KẾT QUẢ")}</h1> ${name(result.winner)} · ${reasons[result.reason]}</div>` : `<div class="winnerBand"><div class="royalSeal" aria-hidden="true"></div><div><small>${title()} · ${summary(room.settings)}</small><h1>${name(result.winner)}</h1><strong>${reasons[result.reason]} ${patterns[result.pattern] || ""}</strong></div></div>`}
 ${
   phom()
     ? phomView.results(state, name)
     : players
         .slice()
         .sort(
           (a, b) =>
             Number(b.i === result.winner) - Number(a.i === result.winner) ||
             b.delta - a.delta,
         )
         .map(
           (p) =>
             `<div data-chat-seat="${p.i}" class="friendRow ${p.i === result.winner ? "victor" : ""}">${face(p.pic ?? -1)}<div>${name(p.i)}<small class="leftover">${(p.hand || []).map((c) => card(c, false, true)).join("")}</small></div><strong class="${p.delta < 0 ? "negative" : ""}">${p.delta > 0 ? "+" : ""}${coinAmount(p.delta)}</strong></div>`,
         )
         .join("")
 }
 <div class="samReceipt">${transfers.map((v) => name(v.from) + " → " + name(v.to) + " · " + (v.why === "out" ? t("Cards left", "Bài còn lại") : reasons[v.why]) + " ×" + v.multiple + " · " + coinAmount(v.amount) + (v.amount < v.multiple * room.settings.stake ? t(" (limited)", " (thiếu xu)") : "")).join("<br>")}</div>
 <div class="handFooter">${tableChat.buttons(game)} ${phom() ? btn(t("Share", "Chia sẻ"), "sam.share()", "phShare") : ""} ${phase === "saving" ? t("Saving results…", "Đang lưu kết quả…") : btn(t("Exit", "Thoát"), "sam.menu()") + " " + (short ? t("Insufficient coins for the next hand", "Không đủ xu cho ván sau") : seat?.ready ? "✓ " + t("Ready", "Sẵn sàng") : btn(t("Ready", "Sẵn sàng"), "sam.ready()", "green"))}
 ${room.nextIn != null ? "<p>" + t("Next hand in ", "Ván mới sau ") + '<strong id="nextHand"></strong> · ' + room.seats.filter((p) => p?.ready).length + "/" + room.seats.filter(Boolean).length + " " + t("ready", "sẵn sàng") + "</p>" : ""}</div></div>`;
  }
  function render() {
    main.className = "samWorld samPlaying";
    const top = `<div class="samTop">${btn(room.code.slice(0, 4) + "-" + room.code.slice(4) + " " + icon("copy"), "online.copyCode()", "inGameCode")}<span>${summary(room.settings)}${room.settings.practice ? "" : ' · <span class="coin">★</span> <span data-wallet>' + coinAmount(social.balance || 0) + "</span>"}</span><div><button aria-label="${t("Players", "Người chơi")}" onclick="sam.roster()">${icon("users-round")}</button>${btn(t("Rules", "Luật chơi"), "sam.rules()")}${boardView.buttons(state.result ? null : game)}</div></div>`;
    if (phom()) {
      const toolbar = `<div class="samTop phTop"><button class="inGameCode" onclick="online.copyCode()">Phỏm · ${room.code} ${icon("copy")}<small>${room.settings.practice ? t("Practice", "Chơi thử") : t("Stake", "Mức cược")} · ${coinAmount(room.settings.stake)} ${t("coins", "xu")}</small></button><div>${boardView.buttons(state.result ? null : game)}<button class="phMenu" aria-label="Menu" onclick="sam.options()">☰</button></div></div>`;
      phomView.render(
        state,
        room,
        toolbar,
        name,
        state.result ? report() : "",
        sortButton(),
        grouped[game] ? orderHand : null,
      );
      tick();
      return;
    }
    const self = room.self,
      ix = state.players.findIndex((p) => p.i === self);
    const others =
      ix < 0
        ? state.players
        : state.players.slice(ix + 1).concat(state.players.slice(0, ix));
    const positions = [
      [],
      ["north"],
      ["west", "east"],
      ["west", "north", "east"],
      ["west", "northLeft", "northRight", "east"],
    ][others.length];
    const center = state.pile.length
      ? '<div class="samStack">' +
        state.history
          .slice()
          .reverse()
          .map(
            (cards) =>
              '<div class="samPile past">' +
              cards.map((c) => card(c, false, true)).join("") +
              "</div>",
          )
          .join("") +
        '<div class="samPile">' +
        state.pile.map((c) => card(c)).join("") +
        "</div></div><small>" +
        name(state.leader) +
        (state.chain ? " · ×" + state.transfers.at(-1).multiple : "") +
        "</small>"
      : '<div class="feltMark">♠ ♥ ♦ ♣<br>Sâm lốc</div>';
    main.innerHTML = `${top}
 <div class="felt" ${state.result ? "inert" : ""}><div class="opponents">${others.map((p, i) => opponent(p, positions[i])).join("")}</div>
 <div class="samCenter">${center}</div>
 <div class="samSelf" data-chat-seat="${self}">${face(room.seats[self].pic)}${clean(room.seats[self].name)}${state.caller !== null ? " · " + t("Declared by ", "Báo Sâm · ") + name(state.caller) : ""} <span id="samTime"></span>${sortButton()}</div>
 <div class="samHand">${(mine()?.hand || [])
   .map((c) => card(c, true))
   .join("")}</div></div>
 ${state.result ? '<div class="handSummary">' + report() + "</div>" : '<div class="samActions">' + actions() + "</div>"}`;
    if (grouped[game]) orderHand();
    tick();
    highlight();
  }
  return {
    sortHand() {
      grouped[game] = !grouped[game];
      orderHand();
      const button = main.querySelector(".sortHand");
      button.outerHTML = sortButton();
      main.querySelector(".sortHand")?.focus({ preventScroll: true });
    },
    ready: () => online.ready(state.id),
    options() {
      pop(
        "Phỏm",
        btn(t("Players", "Người chơi"), "sam.roster()") +
          " " +
          btn(t("Rules", "Luật chơi"), "sam.rules()") +
          " " +
          btn(t("Voice chat", "Thoại"), "modal.close();voice.open()"),
      );
    },
    async share() {
      if (!state?.result) return;
      const text =
        "Phỏm · " +
        t("Results", "Kết quả") +
        " · " +
        state.players
          .map(
            (p) =>
              p.name + " " + (p.delta > 0 ? "+" : "") + coinAmount(p.delta),
          )
          .join(" · ");
      try {
        if (navigator.share) await navigator.share({ text });
        else {
          await navigator.clipboard.writeText(text);
          online.notice(t("Result copied", "Đã sao chép kết quả"));
        }
      } catch (err) {
        if (err.name !== "AbortError")
          online.notice(t("Unable to share", "Không thể chia sẻ"));
      }
    },
    roster() {
      pop(
        t("Players", "Người chơi"),
        room.seats
          .map((p, i) =>
            p
              ? "<p>" +
                btn(
                  face(p.pic) +
                    clean(p.name) +
                    (p.watching ? t(" · Watching", " · Đang xem") : "") +
                    (p.kicked ? t(" · Leaving", " · Sắp rời bàn") : ""),
                  "online.profile(" + i + ")",
                ) +
                "</p>"
              : "",
          )
          .join(""),
      );
    },
    sync(r) {
      if (state) {
        if (r.seats[r.self]?.kicked && !room.seats[r.self]?.kicked)
          online.notice(
            t(
              "The host will remove you after this hand",
              "Chủ bàn sẽ mời bạn ra khi hết ván",
            ),
          );
        room = r;
        nextAt = Date.now() + (r.nextIn ?? 0);
        render();
      }
    },
    use,
    title,
    cover,
    quick,
    refreshTables,
    summary,
    menu,
    clear,
    rules,
    update,
    toggle,
    send,
    hint,
    get active() {
      return active;
    },

    get done() {
      return state?.phase === "done";
    },
  };
})();
