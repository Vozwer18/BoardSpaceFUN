const phomView = (() => {
  const symbol = (id) => "♥♦♣♠"[id % 4];
  const rank = (id) =>
    "A 2 3 4 5 6 7 8 9 10 J Q K".split(" ")[Math.floor(id / 4)];
  const label = (id) => rank(id) + symbol(id);
  const red = (id) => (id % 4 < 2 ? "red" : "");
  function card(id, attrs = "") {
    const tag = attrs ? "button" : "span",
      corner = "<span>" + rank(id) + "<br>" + symbol(id) + "</span>";
    return `<${tag} class="playingCard ${red(id)}" aria-label="${label(id)}" ${attrs}>${corner}<em>${symbol(id)}</em>${corner}</${tag}>`;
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
            "Four seats, counterclockwise. The leader gets 10 cards and discards first. Others get 9. Draw from the stock or take the last discard to complete a meld.",
            "4 người đi ngược chiều kim đồng hồ. Nhà đầu nhận 10 lá và đánh trước, mỗi nhà còn lại nhận 9 lá. Bốc nọc hoặc ăn lá vừa đánh để tạo phỏm.",
          ),
          t(
            "Meld 3 or 4 of one rank or a suited run of 3 or more. A–2–3 and Q–K–A are valid, K–A–2 is not. Taken cards must stay in separate, non-overlapping melds.",
            "Phỏm gồm 3–4 lá cùng số, hoặc ít nhất 3 lá liên tiếp cùng chất. Có A–2–3 và Q–K–A, không có K–A–2. Mỗi lá ăn phải luôn nằm trong phỏm, mỗi lá chỉ thuộc một phỏm.",
          ),
          t(
            "Take a discard for 1×, 2×, then 3×. A fourth-round discard costs 4× instead. On round 4 lay down the suggested melds, then send matching cards to earlier melds before your last discard.",
            "Ăn cây thường lần lượt ×1, ×2, ×3. Ăn cây chốt tính ×4. Ở vòng 4, hạ phỏm được gợi ý rồi gửi bài rác vào phỏm đã hạ trước khi đánh lá cuối.",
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
  const strip = (cards) =>
    cards.map((c) => `<b class="mini ${red(c)}">${label(c)}</b>`).join("");
  const melds = (groups) =>
    groups.map((g) => '<span class="phGroup">' + strip(g) + "</span>").join("");
  function results(state, name) {
    const r = state.result;
    return (
      (r.denSeat != null
        ? "<p>" +
          name(r.denSeat) +
          (r.denReason === "three"
            ? t(" pays for feeding 3 cards", " đền do cho ăn 3 cây")
            : t(" pays for the final discard", " đền chốt")) +
          "</p>"
        : "") +
      state.players
        .slice()
        .sort((a, b) => (a.place ?? 5) - (b.place ?? 5))
        .map(
          (p) =>
            `<div class="friendRow phResult">${face(p.pic)}<div>${p.place ? "#" + p.place + " " : ""}${name(p.i)} ${p.isMom ? " · Móm" : r.reason === "points" ? " · " + p.points + t(" pts", " điểm") : ""}<small>${melds(p.phoms)} ${p.hand.map(label).join(" ")}</small></div><strong class="${p.delta < 0 ? "negative" : ""}">${p.delta > 0 ? "+" : ""}${coinAmount(p.delta)}</strong></div>`,
        )
        .join("")
    );
  }
  let game,
    selected = null;
  function play(action) {
    if (!game) return;
    online.play({ id: game.id, serial: game.serial, action, card: selected });
  }
  function select(id) {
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
    if (data.turn !== self) return t("Waiting for ", "Chờ ") + name(data.turn);
    const action = (key, text, primary = false) =>
      btn(text, "phomView.play('" + key + "')", primary ? "samGold" : "");
    switch (data.phase) {
      case "TURN_ACTION":
        return (
          action("DRAW", t("Draw", "Bốc nọc"), !data.legal.includes("EAT")) +
          (data.legal.includes("EAT")
            ? action("EAT", t("Take ", "Ăn ") + label(data.last.id), true)
            : "")
        );
      case "SHOWDOWN_MELD":
        return action(
          "MELD",
          data.preview.length
            ? t("Lay melds", "Hạ phỏm")
            : t("No melds", "Hạ móm"),
          true,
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
  function render(data, room, top, name, report) {
    if (data.id !== game?.id || data.serial !== game?.serial) selected = null;
    game = data;
    const self = room.self,
      me = data.players[self],
      current = data.players[data.turn];
    const eaten = new Set(
      data.players.flatMap((p) => p.eatenCards.map((c) => c.id)),
    );
    function seat(p) {
      const pos = ["south", "east", "north", "west"][(4 + p.i - self) % 4];
      const drops = p.discardedCards
        .filter((c) => !eaten.has(c.id))
        .map((c) => c.id);
      return `<div class="phSeat ${pos} ${p.i === data.turn ? "on" : ""}">
      <button onclick="online.profile(${p.i})">${face(p.pic)}<span><strong>${name(p.i)}</strong><small>${p.i === data.dealer ? "♦ " : ""}${p.count}${t(" cards", " lá")} · ${t("Taken ", "Ăn ")}${p.eatenCards.length}</small></span></button>
      ${p.i !== self && p.isMom === null ? '<div class="phBacks" aria-hidden="true">' + "<span></span>".repeat(p.count) + "</div>" : ""}
      <div class="phDrops">${strip(drops)}</div>
      ${p.phoms.length ? '<div class="phMelds">' + melds(p.phoms) + "</div>" : p.isMom ? "<small>Móm</small>" : ""}</div>`;
    }
    const ev = data.event,
      verb = {
        DRAW: t("drew", "bốc nọc"),
        EAT: t("took", "ăn"),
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
                ? t("Take or draw", "Ăn bài hoặc bốc nọc")
                : t("Draw from stock", "Bốc một lá từ nọc");
    main.className = "samWorld samPlaying phomPlaying";
    main.innerHTML =
      top +
      `<section class="phFelt" ${report ? "inert" : ""}>
     ${data.players.map(seat).join("")}
     <div class="phMiddle"><strong>${t("Round ", "Vòng ")}${Math.min(4, current.discardedCards.length + 1)}/4　<span id="samTime"></span></strong>
       <div class="phPiles"><button class="phStock" aria-label="${t("Draw", "Bốc nọc")}" onclick="phomView.play('DRAW')" ${draw ? "" : "disabled"}><b>${data.noc}</b><small>${t("Stock", "Nọc")}</small></button>
       <button class="phLast" aria-label="${t("Take", "Ăn bài")}" onclick="phomView.play('EAT')" ${eat ? "" : "disabled"}>${data.last ? card(data.last.id) : "♧"}</button></div>
       <small>${name(ev.seat)} ${verb} ${ev.card != null ? label(ev.card) : ""}</small></div>
     <div class="phPrompt">${prompt}</div>
     <div class="samHand">${me.hand.map((id) => card(id, `data-card="${id}" onclick="phomView.select(${id})" aria-pressed="${selected === id}" ${data.legal?.includes(id) ? "" : "disabled"} ${eaten.has(id) ? "data-eaten" : data.drawn === id ? "data-new" : ""}`)).join("")}</div>
    </section>` +
      (report
        ? '<div class="handSummary">' + report + "</div>"
        : '<div class="samActions">' + actions(data, self, name) + "</div>");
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
