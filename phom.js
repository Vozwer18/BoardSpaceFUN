const phomView = (() => {
  const symbol = (id) => "♥♦♣♠"[id % 4];
  const rank = (id) =>
    "A 2 3 4 5 6 7 8 9 10 J Q K".split(" ")[Math.floor(id / 4)];
  const label = (id) => rank(id) + symbol(id);
  const red = (id) => (id % 4 < 2 ? "red" : "");
  function card(id, attrs = "") {
    const tag = attrs ? "button" : "span";
    return `<${tag} class="playingCard ${red(id)}" aria-label="${label(id)}" ${attrs}>${cardFace(rank(id), symbol(id), "duck")}</${tag}>`;
  }
  const fan = () =>
    '<span class="samFan">' +
    [41, 45, 49, 1].map((id) => card(id)).join("") +
    "</span>";
  const cover = () => '<span class="cover phomCover">' + fan() + "</span>";
  function rules() {
    pop(
      t("Phỏm rules", "Luật Phỏm"),
      '<div class="samRules">' +
        [
          t(
            "2–4 players, counterclockwise. The leader gets 10 cards and discards first. Others get 9. Draw from the stock or take the last discard to complete a meld.",
            "2–4 người đi ngược chiều kim đồng hồ. Nhà đầu nhận 10 lá và đánh trước, mỗi nhà còn lại nhận 9 lá. Bốc nọc hoặc ăn lá vừa đánh để tạo phỏm.",
          ),
          t(
            "Meld 3 or 4 of one rank or a suited run of 3 or more. A–2–3 and Q–K–A are valid, K–A–2 is not. Each meld may contain at most one taken card. A six-card run with two taken cards must split into two triples with one taken card each.",
            "Phỏm gồm 3–4 lá cùng số, hoặc ít nhất 3 lá liên tiếp cùng chất. Có A–2–3 và Q–K–A, không có K–A–2. Mỗi phỏm chỉ được có tối đa 1 lá ăn. Dây 6 lá có 2 lá ăn phải tách được thành 2 phỏm 3 lá, mỗi phỏm có 1 lá ăn. Mỗi lá chỉ thuộc một phỏm.",
          ),
          t(
            "Take a discard for 1×, 2×, then 3×. A final discard costs 4×. Taking rotates discard piles one seat. Before your fourth visible discard, select melds or use Auto, then send cards. If a rotation leaves three discards after you have laid your melds, play again on your turn. Taken cards keep their blue border in the meld. Unless someone wins by Ù, score once every seat shows four discards.",
            "Ăn cây thường lần lượt ×1, ×2, ×3. Ăn cây chốt tính ×4. Khi ăn, các chồng bài đánh xoay một ghế. Khi trước mặt có 3 lá đã đánh, chọn bài để hạ hoặc bấm Hạ tự động rồi gửi bài. Đã hạ mà sau khi xoay chỉ còn 3 lá trước mặt thì vẫn được đánh tiếp khi đến lượt. Lá ăn giữ viền xanh trong bộ đã hạ. Nếu không ai Ù, tính điểm khi mỗi người có 4 lá đã đánh trước mặt.",
          ),
          t(
            "Lowest deadwood wins. A is 1, J/Q/K are 11/12/13. Earlier melds break ties. No meld ranks last, in play order. Second to fourth pay 1×, 2×, 3×. No meld pays 5× instead.",
            "Ít điểm rác nhất thắng. A tính 1, J/Q/K tính 11/12/13. Bằng điểm thì người hạ trước xếp trên. Móm xếp cuối theo thứ tự hạ. Nhì, ba, tư trả ×1, ×2, ×3. Móm trả ×5 thay thứ hạng.",
          ),
          t(
            "Meld all 9 or send all leftovers for 5× each. All 10 pay 10× each. Optional Ù khan pays 5× for no pairs or suited ranks within two steps, including Q–A and K–A.",
            "Ù thường và Ù gửi thu ×5 mỗi người. Ù tròn cả 10 lá thu ×10. Nếu bật Ù khan, bài chia không có đôi hoặc cạ cùng chất cách 1–2 bậc, kể cả Q–A và K–A, thắng ×5.",
          ),
          t(
            "Feeding the winner three cards pays for everyone. Otherwise, if enabled, the last player whose final discard was taken pays for everyone. Taken-card penalties are separate. 15 seconds per action. Entry costs no fee and requires 20× in the shared wallet for coin tables.",
            "Cho người Ù ăn 3 cây phải đền cả làng. Nếu không, khi bật đền chốt, nhà bị ăn chốt gần nhất đền cả làng. Tiền ăn cây tính riêng. Mỗi thao tác có 15 giây. Bàn xu cần số dư ×20, hết xu thì chia theo tỷ lệ.",
          ),
        ]
          .map((x) => "<p>" + x + "</p>")
          .join("") +
        "</div>",
    );
  }
  const reasons = () => ({
    points: t("Lowest score", "Thắng điểm"),
    u: "Ù",
    khan: "Ù khan",
    tron: "Ù tròn",
    gui: "Ù gửi",
    den: t("Liability", "Đền Ù"),
    eat: t("Take", "Ăn cây"),
    chot: t("Final card", "Ăn chốt"),
    mom: "Móm",
    rank: t("Placement", "Thứ hạng"),
  });
  const strip = (cards, eaten = []) =>
    cards
      .map(
        (c) =>
          `<b class="mini ${red(c)} ${eaten.some((v) => v.id === c) ? "fromDiscard" : ""}">${label(c)}</b>`,
      )
      .join("");
  const melds = (groups, eaten) =>
    groups
      .map((g) => '<span class="phGroup">' + strip(g, eaten) + "</span>")
      .join("");
  // One public rack per seat. A taken card moves into its meld and keeps
  // its outline. Cards already laid are never drawn a second time.
  function rack(p) {
    const laid = new Set(p.phoms.flat());
    const taken = new Set(p.eatenCards.map((c) => c.id));
    const loose = [...taken].filter((id) => !laid.has(id));
    const cell = (id, sideways = false) =>
      `<span class="${sideways ? "taken" : "laid"} ${taken.has(id) ? "fromDiscard" : ""}" data-drop="${id}">${card(id)}</span>`;
    const groups = p.phoms
      .map(
        (group) =>
          `<span class="laidGroup">${group.map((id) => cell(id)).join("")}</span>`,
      )
      .join("");
    const size = laid.size + loose.length;
    // A group exposes its first card and a fraction of each following card.
    // Reserve extra room for sideways cards and gaps between groups.
    const units =
      p.phoms.length +
      (laid.size - p.phoms.length) * 0.42 +
      (loose.length ? 1.36 + 0.67 * (loose.length - 1) : 0);
    const gaps = Math.max(0, p.phoms.length + loose.length - 1);
    return `<div class="phTaken" style="--units:${Math.max(1, units)};--gaps:${gaps}">${groups}${loose.map((id) => cell(id, true)).join("")}${p.isMom && !size ? '<strong class="mom">MÓM</strong>' : ""}</div>`;
  }
  function results(state, name) {
    const r = state.result;
    const places = vi
      ? ["Nhất", "Nhì", "Ba", "Bét"]
      : ["1st", "2nd", "3rd", "4th"];
    const penalty =
      r.denSeat != null
        ? `<p>${name(r.denSeat)} ${r.denReason === "three" ? t("pays for feeding three cards", "đền do cho ăn 3 cây") : t("pays for the final discard", "đền chốt")}</p>`
        : "";
    return (
      penalty +
      `<div class="phResults" style="--total:${state.players.length}">${state.players
        .map((p) => {
          const rank = p.place ? places[p.place - 1] : t("Lost", "Thua");
          const sub = p.isMom
            ? "Móm"
            : p.points != null
              ? p.points + t(" pts", " điểm")
              : "";
          return `<div data-chat-seat="${p.i}" class="resultPlace ${p.i === r.winner ? "victor" : ""}">
        <h2>${rank}</h2>${face(p.pic)}<strong>${name(p.i)}</strong>
        <div class="cashBand ${p.delta < 0 ? "negative" : ""}">${p.delta > 0 ? "+" : ""}${coinAmount(p.delta)} <span class="coin">★</span></div>
        <div class="phRemains" style="--n:${p.hand.length}">${p.hand.map((c) => card(c)).join("")}</div>
        <small>${sub}</small>${melds(p.phoms, p.eatenCards)}
      </div>`;
        })
        .join("")}</div>`
    );
  }
  const laying = new Set();
  let game,
    selected = null;
  function play(action) {
    if (!game) return;
    if (action === "LAY")
      online.play({
        id: game.id,
        serial: game.serial,
        action: "MELD",
        cards: [...laying],
      });
    else
      online.play({ id: game.id, serial: game.serial, action, card: selected });
  }
  function updateLay() {
    const valid = game.meldChoices?.some((groups) => {
      const cards = groups.flat();
      return cards.length === laying.size && cards.every((c) => laying.has(c));
    });
    $("#phLay").disabled = !valid;
    main
      .querySelectorAll("[data-card]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", laying.has(+el.dataset.card)),
      );
    $(".phPrompt").textContent = valid
      ? [...laying].map(label).join(" ")
      : t("Select a meld or use Auto", "Chọn các lá tạo phỏm hoặc hạ tự động");
  }
  function select(id) {
    if (game?.meldChoices?.length) {
      if (laying.has(id)) laying.delete(id);
      else laying.add(id);
      return updateLay();
    }
    if (!game?.legal?.includes(id)) return;
    selected = selected === id ? null : id;
    main
      .querySelectorAll("[data-card]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", +el.dataset.card === selected),
      );
    const button = $("#phDiscard");
    if (button) {
      button.disabled = selected == null;
      button.textContent =
        t("Discard", "Đánh") + (selected == null ? "" : " " + label(selected));
    }
  }
  function actions(data, self, name) {
    if (!data.players.some((p) => p.i === self))
      return t(
        "Watching · You join next hand",
        "Đang xem · Bạn sẽ chơi từ ván sau",
      );
    if (data.turn !== self) return t("Waiting for ", "Chờ ") + name(data.turn);
    const action = (key, text, primary = false) =>
      btn(text, "phomView.play('" + key + "')", primary ? "samGold" : "");
    switch (data.phase) {
      case "TURN_ACTION":
        return (
          action("DRAW", t("Draw", "Bốc bài"), !data.legal.includes("EAT")) +
          (data.legal.includes("EAT")
            ? action("EAT", t("Take ", "Ăn ") + label(data.last.id), true)
            : "")
        );
      case "SHOWDOWN_MELD":
        if (!data.preview.length)
          return action("MELD", t("No melds", "Hạ móm"), true);
        return (
          `<button id="phLay" onclick="phomView.play('LAY')" disabled>${t("Lay meld", "Hạ phỏm")}</button>` +
          action("MELD", t("Auto", "Hạ tự động"), true)
        );
      case "TURN_DISCARD":
        return (
          (data.legal.includes("SEND")
            ? action(
                "SEND",
                t("Send ", "Gửi ") + data.preview.length + t(" cards", " lá"),
                true,
              )
            : "") +
          btn(t("Hint", "Gợi ý"), "phomView.hint()") +
          `<button id="phDiscard" class="samGold" onclick="phomView.play('DISCARD')" disabled>${t("Discard", "Đánh")}</button>`
        );
    }
    return "";
  }
  function render(data, room, top, name, report, sortButton = "", orderHand) {
    const changed = data.id !== game?.id || data.serial !== game?.serial;
    const rotate =
      changed &&
      ["EAT", "MELD", "SEND"].includes(data.event.action) &&
      game?.id === data.id;
    const origins = new Map();
    if (rotate) {
      main
        .querySelectorAll("[data-card]")
        .forEach((el) =>
          origins.set(el.dataset.card, el.getBoundingClientRect()),
        );
      main
        .querySelectorAll("[data-drop]")
        .forEach((el) =>
          origins.set(el.dataset.drop, el.getBoundingClientRect()),
        );
    }
    const animate =
      changed &&
      data.id === game?.id &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const source =
      data.event.action === "DRAW"
        ? $(".phStock")
        : $(`[data-card="${data.event.card}"]`) ||
          $(`[data-chat-seat="${data.event.seat}"]`);
    const fromRect = animate ? source?.getBoundingClientRect() : null;
    if (changed) {
      selected = null;
      laying.clear();
    }
    game = data;
    const self = room.self,
      me = data.players.find((p) => p.i === self);
    const eaten = new Set(me?.eatenCards.map((c) => c.id));
    const around = data.players
      .map((q) => q.i)
      .sort((a, b) => ((a - self + 4) % 4) - ((b - self + 4) % 4));
    const slots = !me
      ? ["east", "north", "west"]
      : around.length === 2
        ? ["south", "north"]
        : around.length === 3
          ? ["south", "east", "west"]
          : ["south", "east", "north", "west"];
    function seat(p) {
      const pos = slots[around.indexOf(p.i)];
      const drops = p.discardedCards.slice(-4);
      const hidden = p.discardedCards.slice(0, -4);
      const piles = hidden.length
        ? `<details class="olderDrops"><summary>+${hidden.length}</summary><div>${strip(hidden.map((c) => c.id))}</div></details>`
        : "";
      const slot = room.seats[p.i];
      const funds =
        slot?.balance != null && !room.settings.practice
          ? coinAmount(slot.balance) + " ★"
          : slot?.bot
            ? t("Bot", "Máy")
            : t("Practice", "Chơi thử");
      const transfer =
        data.event.action === "EAT" && !data.result
          ? data.transfers.at(-1)
          : null;
      const sign = transfer?.from === p.i ? -1 : transfer?.to === p.i ? 1 : 0;

      const back =
        p.i !== self && !report
          ? `<span class="phBacks" title="${p.count}${t(" cards", " lá")}"><b>${p.count}</b></span>`
          : "";
      return `<div class="phSeat ${pos} ${p.i === data.turn ? "on" : ""}">
      <button class="phPerson" data-chat-seat="${p.i}" onclick="online.profile(${p.i})">
       <strong>${p.i === data.dealer ? '<span class="dealer">♛</span> ' : ""}${name(p.i)}</strong>${face(p.pic)}<small>${funds}</small>
       ${sign ? `<span class="phCash ${sign < 0 ? "loss" : ""}">${sign > 0 ? "+" : "−"}${coinAmount(transfer.multiple * room.settings.stake)}</span>` : ""}
      </button>
      ${back}
      ${rack(p)}
      <div class="phDrops">${piles}${drops.map((c) => `<span class="discard ${c.id === data.last?.id ? "latest" : ""}" data-drop="${c.id}">${card(c.id)}</span>`).join("")}</div>
      </div>`;
    }
    const ev = data.event,
      verb = {
        DRAW: t("drew", "bốc bài"),
        EAT: t("took", "vừa ăn"),
        DISCARD: t("discarded", "đánh"),
        SEND: t("sent cards", "gửi bài"),
        MELD: t("laid melds", "hạ phỏm"),
        DEALING: t("leads", "đi đầu"),
      }[ev.action];
    const draw = data.legal?.includes("DRAW"),
      eat = data.legal?.includes("EAT");
    const prompt =
      data.turn !== self
        ? ""
        : data.phase === "SHOWDOWN_MELD"
          ? melds(data.preview) || "Móm"
          : data.preview?.length
            ? data.preview
                .map((m) => label(m.id) + " → " + name(m.seat))
                .join(" · ")
            : data.phase === "TURN_DISCARD"
              ? (data.drawn != null
                  ? t("Drew ", "Vừa bốc ") + label(data.drawn) + " · "
                  : "") + t("Choose a card to discard", "Chọn một lá để đánh")
              : eat
                ? t("Take or draw", "Ăn hoặc bốc bài")
                : t("Draw a card", "Bốc một lá bài");
    main.className = "samWorld samPlaying phomPlaying";
    main.innerHTML =
      `<section class="phFelt" ${report ? "inert" : ""}>
       ${top}
       ${data.players.map(seat).join("")}
       <div class="phMiddle">
        <button class="phStock" aria-label="${t("Draw", "Bốc bài")}" onclick="phomView.play('DRAW')" ${draw ? "" : "disabled"}><b>${data.noc}</b></button>
        <div class="phTimer"><strong id="samTime"></strong><span>${data.finalRound ? t("Final round", "Vòng chốt") : ""}</span></div>
        <div class="phEvent">${name(ev.seat)} ${verb} ${ev.card != null ? label(ev.card) : ""}</div>
       </div>
       <div class="phPrompt">${prompt}</div>
       ${sortButton}
       <div class="samHand">${(me?.hand || []).map((id) => card(id, `data-card="${id}" onclick="phomView.select(${id})" aria-pressed="${selected === id}" ${data.legal?.includes(id) || data.meldChoices?.length ? "" : "disabled"} ${eaten.has(id) ? "data-eaten" : data.drawn === id ? "data-new" : ""}`)).join("")}</div>
       ${report ? "" : '<div class="samActions">' + actions(data, self, name) + "</div>"}
      </section>` +
      (report ? '<div class="handSummary">' + report + "</div>" : "");
    orderHand?.();
    if ($("#phLay")) updateLay();
    if (rotate && animate) {
      main.querySelectorAll("[data-drop]").forEach((el) => {
        const from = origins.get(el.dataset.drop);
        if (
          !from ||
          (el.classList.contains("taken") &&
            +el.dataset.drop !== data.event.card)
        )
          return;
        const to = el.getBoundingClientRect();
        el.animate(
          [
            { transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
            { transform: getComputedStyle(el).transform },
          ],
          { duration: 550, easing: "ease-out" },
        );
      });
    }
    if (
      animate &&
      fromRect &&
      (ev.action === "DISCARD" || ev.action === "DRAW")
    ) {
      const target =
        ev.action === "DISCARD"
          ? $(".discard.latest")
          : ev.seat === self
            ? $(".samHand [data-new]")
            : $(`[data-chat-seat="${ev.seat}"] + .phBacks`);
      if (target) {
        const to = target.getBoundingClientRect();
        target.animate(
          [
            {
              transform: `translate(${fromRect.left - to.left}px,${fromRect.top - to.top}px) rotate(-12deg)`,
              opacity: 0.4,
            },
            { transform: getComputedStyle(target).transform, opacity: 1 },
          ],
          { duration: 350, easing: "ease-out" },
        );
      }
    }
    if (eat) {
      const target = main.querySelector(".discard.latest");
      if (target) {
        target.setAttribute("role", "button");
        target.setAttribute(
          "aria-label",
          t("Take ", "Ăn ") + label(data.last.id),
        );
        target.tabIndex = 0;
        target.onclick = () => play("EAT");
        target.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            play("EAT");
          }
        };
      }
    }
    if (selected != null) {
      const c = selected;
      selected = null;
      select(c);
    }
  }
  return {
    fan,
    cover,
    render,
    rules,
    reasons,
    results,
    select,
    play,
    hint() {
      selected = null;
      select(game.hint.card ?? game.legal.find(Number.isInteger));
    },
  };
})();
