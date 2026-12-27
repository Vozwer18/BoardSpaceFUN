// Keep the editor and live messages outside main, which is rebuilt every turn.
const tableChat = (() => {
  const packs = {
    sam: [
      "HEHE",
      "HEO NÈ!",
      "CHƯA TÂY ĐÂU!",
      "LOVE",
      "BÁO SÂM!",
      "ĐEN NHƯ CHÓ",
      "BỰC MÌNH!",
      "GG",
      "TỚI LUÔN!",
    ],
    tienlen: [
      "ỐI DỒI ƠI!",
      "BÀI NÀY VỨT!",
      "ĐƯA T CON DAO!",
      "2 MÀ TO À?!",
      "UỐNG NƯỚC ĐI!",
      "CÓ HƯỚNG DƯƠNG KH?",
      "LOVE",
      "PA ĐÔI THÔNG!",
      "TỨ QUÝ NÀY!",
    ],
    phom: [
      "TÝ Ù KHAN RỒI",
      "GG",
      "CHIA BÀI NGU V",
      "CHÁY RỒI",
      "XIN CON ĐI!",
      "LOVE LOVE",
      "CÓ BIẾT ĐÁNH KHÔNG?!",
      "M BỊ ĐIÊN À?!",
      "CON GÌ CŨNG ĂN!",
    ],
    city: [
      "MUỐN ĐI TÙ",
      "ĐEN VL!!",
      "ĐM THẰNG CODE",
      "M CODE GAME À!?",
      "BÁN CÁI Ô ĐẤY ĐI",
      "HEHE",
      "LOVE",
      "PHÁ NHÀ NÓ ĐI",
      "CHO M CHẾT",
    ],
  };
  const live = new Map();
  let panel,
    next = 0;
  function buttons(game) {
    const control = (kind, label, art) =>
      `<button type="button" class="talkBtn ${kind}" data-pack="${game}" aria-label="${label}" title="${label}" onclick="tableChat.open(this)"><svg viewBox="0 0 24 24" aria-hidden="true">${art}</svg></button>`;
    return (
      control(
        "writeChat",
        t("Chat", "Nhắn tin"),
        '<path d="M5 4h14q2 0 2 2v9q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2ZM7 9h10M7 13h6"/>',
      ) +
      control(
        "quickEmoji",
        t("Stickers", "Emoji nhanh"),
        '<circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 9v1m6-1v1"/>',
      )
    );
  }
  const current = () => $(".writeChat")?.dataset.pack;
  function sticker(i) {
    const game = current();
    const label = packs[game][i];
    if (game === "tienlen") {
      // Square viewports over the two original sheets, including their captions.
      const [left, top] = [
        [239, 18],
        [745, 18],
        [241, 384],
        [745, 384],
        [97, 23],
        [494, 23],
        [882, 23],
        [294, 382],
        [690, 382],
      ][i];
      return `<span class="reaction tienlen" role="img" aria-label="${label}"><span style="background-image:url(assets/emo${i < 4 ? 4 : 5}.webp);background-position:${(left * 100) / (1344 - 365)}% ${(top * 100) / (756 - 365)}%"></span></span>`;
    }
    // The original City sheet already includes its captions. Sample each
    // 300px square inside the screenshot margins, without resampling the asset.
    if (game === "city") {
      const x = (100 * (6 + 300 * (i % 3))) / (915 - 300);
      const y = (100 * (13 + 300 * Math.floor(i / 3))) / (922 - 300);
      return `<span class="reaction city" role="img" aria-label="${label}"><span style="background-position:${x}% ${y}%"></span></span>`;
    }
    // Heart stickers are image-only. Keep the accessible name and pack index.
    const caption =
      label === "LOVE" || label === "LOVE LOVE" ? "" : `<b>${label}</b>`;
    return `<span class="reaction ${game}" role="img" aria-label="${label}"><span style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></span>${caption}</span>`;
  }
  function close() {
    panel?.remove();
    panel = null;
  }
  function place(node, anchor) {
    const rect = anchor.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const left = Math.max(
      6,
      Math.min(innerWidth - node.offsetWidth - 6, x - node.offsetWidth / 2),
    );
    const above = rect.top > innerHeight / 2;
    node.classList.toggle("above", above);
    node.style.left = left + "px";
    node.style.top =
      Math.max(
        6,
        Math.min(
          innerHeight - node.offsetHeight - 6,
          above ? rect.top - node.offsetHeight - 9 : rect.bottom + 9,
        ),
      ) + "px";
    node.style.setProperty(
      "--tip",
      Math.min(node.offsetWidth - 14, Math.max(14, x - left)) + "px",
    );
  }
  function position() {
    const result = !!$(".handSummary");
    if (panel) {
      const anchor = $("." + panel.dataset.anchor);
      if (anchor) place(panel, anchor);
      else close();
    }
    for (const [i, node] of live) {
      const anchor = result
        ? $(`.samReport [data-chat-seat="${i}"] .avatar`) || $(".winnerBand")
        : $(`[data-chat-seat="${i}"],.score.seat${i}`) || $(".samTop");
      if (
        !anchor ||
        current() !== node.dataset.pack ||
        result !== node.hasAttribute("data-result")
      ) {
        node.remove();
        live.delete(i);
      } else place(node, anchor);
    }
  }
  function receive({ seat, text, emoji, name }) {
    if (!current()) return;
    live.get(seat)?.remove();
    const bubble = document.createElement("div");
    bubble.className = "chatBubble";
    bubble.dataset.pack = current();
    bubble.toggleAttribute("data-result", !!$(".handSummary"));
    if (text && [...text].length > 65) bubble.classList.add("longText");
    bubble.setAttribute("role", "status");
    if (emoji != null) bubble.innerHTML = sticker(emoji);
    else bubble.textContent = text;
    if (name && !$(`[data-chat-seat="${seat}"],.score.seat${seat}`)) {
      const who = document.createElement("strong");
      who.textContent = name + " ";
      bubble.prepend(who);
    }
    live.set(seat, bubble);
    document.body.append(bubble);
    position();
    setTimeout(() => {
      bubble.remove();
      if (live.get(seat) === bubble) live.delete(seat);
    }, 4500);
  }
  function send(fields) {
    if (Date.now() < next) return;
    next = Date.now() + 800;
    if (current() === "city" && !match?.remote) {
      const me =
        match.players.find((p) => !p.key && !p.bot) ||
        match.players.find((p) => !p.bot);
      if (me) receive({ seat: me.i, ...fields });
    } else online.chat(fields);
    close();
  }
  function open(anchor) {
    const kind = anchor.classList.contains("quickEmoji")
      ? "quickEmoji"
      : "writeChat";
    const toggle = panel?.dataset.anchor === kind;
    close();
    if (toggle) return;
    panel = document.createElement(kind === "quickEmoji" ? "div" : "form");
    panel.className = "chatPanel " + kind + "Panel";
    panel.dataset.anchor = kind;
    if (kind === "quickEmoji") {
      panel.innerHTML = packs[current()]
        .map(
          (_, i) =>
            `<button type="button" data-emoji="${i}">${sticker(i)}</button>`,
        )
        .join("");
      panel.onclick = (e) => {
        const button = e.target.closest("[data-emoji]");
        if (button) send({ emoji: +button.dataset.emoji });
      };
    } else {
      const hint = t("Message the table", "Nhắn cho cả bàn");
      panel.innerHTML = `<input autocomplete="off" enterkeyhint="send" placeholder="${hint}" aria-label="${hint}"><small>0/100</small><button type="submit" class="green">${t("Send", "Gửi")}</button>`;
      const input = panel.querySelector("input");
      input.oninput = (e) => {
        if (e.isComposing) return;
        input.value = [...input.value].slice(0, 100).join("");
        panel.querySelector("small").textContent =
          [...input.value].length + "/100";
      };
      panel.onsubmit = (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (text && [...text].length <= 100) send({ text });
      };
    }
    document.body.append(panel);
    position();
    panel.querySelector("input")?.focus();
  }
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      if (panel || live.size) position();
    }).observe(main, { childList: true });
    window.addEventListener("resize", position);
    document.addEventListener(
      "scroll",
      () => {
        if (live.size || panel) position();
      },
      true,
    );
    document.addEventListener("pointerdown", (e) => {
      if (panel && !panel.contains(e.target) && !e.target.closest(".talkBtn"))
        close();
    });
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && panel) {
          e.stopImmediatePropagation();
          close();
        }
      },
      true,
    );
  }
  return { buttons, open, receive };
})();
