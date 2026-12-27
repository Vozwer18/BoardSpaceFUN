const coinAmount = (n) => Number(n).toLocaleString(vi ? "vi-VN" : "en-US");
const social = (() => {
  let state = null,
    poll,
    previewTimer,
    epoch = 0;
  const hidden = new Set();
  const label = () => t("Friends", "Bạn bè");
  function wallet() {
    return `<h2 class="coinLine"><span class="coin">★</span>${account ? "<span data-wallet>" + (state ? coinAmount(state.balance) : "…") + "</span> " + t("coins", "xu") : t("5,000 coins", "5.000 xu")}</h2>${account ? "" : "<p>" + t("Daily sign-in bonus.", "Thưởng đăng nhập mỗi ngày.") + "</p>"}${btn(t("Redeem code", "Nhập giftcode"), account ? "social.gift()" : "login()", "green")}`;
  }
  function unread() {
    const count = state?.friends.filter((f) => f.unread).length;
    return `<span id="chatBadge" aria-label="${t("New chats", "Trò chuyện mới")}">${count || ""}</span>`;
  }
  function contact(f, preview = false) {
    const label = t("Message", "Nhắn tin") + " @" + f.username;
    const detail = preview
      ? (f.mine ? t("You: ", "Bạn: ") : "") + f.preview
      : "@" + f.username;
    return `<button class="friendContact" title="${label}" aria-label="${label}"
      onclick="social.chat('${f.username}')">${face(f.avatar)}
      <span>${clean(f.name)}<small>${clean(detail)}</small></span>
      ${f.unread ? '<span class="chatDot" role="img" aria-label="' + t("Unread", "Chưa đọc") + '"></span>' : preview ? "" : icon("messages-square")}</button>`;
  }
  function inbox() {
    const chats = (state?.friends || [])
      .filter((f) => f.accepted && f.preview)
      .sort((a, b) => b.sentAt - a.sentAt);
    if (chats.length) return chats.map((f) => contact(f, true)).join("");
    return (
      '<div class="illustration bubbles">' +
      icon("messages-square") +
      "</div>" +
      (account
        ? t(
            "Tap a friend’s avatar to chat.",
            "Chọn ảnh đại diện của bạn bè để nhắn tin.",
          )
        : t(
            "Your private chats<br> appear here.",
            "Tin nhắn riêng sẽ<br> hiển thị ở đây.",
          ))
    );
  }
  function chat(username) {
    const f = state?.friends.find((f) => f.accepted && f.username === username);
    if (f && main.classList.contains("hub")) friendChat.open(f);
  }
  function rows() {
    return (
      (state?.friends || [])
        .map((f) => {
          const handle = "'" + f.username + "'";
          const action = (type, label, cls = "") =>
            btn(label, "social.act('" + type + "'," + handle + ")", cls);
          const profile =
            f.accepted && main.classList.contains("hub")
              ? contact(f)
              : `${face(f.avatar)}<div>${clean(f.name)}<small>@${f.username}</small></div>`;
          return `<div class="friendRow">${profile}${f.accepted ? (online.code ? action("invite", t("Invite", "Mời ngay"), "green") : action("remove", t("Unfriend", "Hủy kết bạn"))) : f.outgoing ? action("remove", t("Cancel request", "Hủy yêu cầu")) : action("accept", t("Accept", "Đồng ý"), "green") + action("remove", "×")}</div>`;
        })
        .join("") ||
      "<p>" +
        t(
          "Add a friend by username to invite them to a room.",
          "Thêm bạn bằng tên đăng nhập để mời nhanh vào phòng.",
        ) +
        "</p>"
    );
  }
  function panel() {
    if (!account)
      return (
        '<div class="illustration">' +
        icon("users-round") +
        "</div>" +
        t(
          "Login to connect with your friends",
          "Đăng nhập để kết nối với bạn bè",
        ) +
        "<br>" +
        btn(loginText(), "login()", "green")
      );
    return (
      (state?.friends || [])
        .filter((f) => f.accepted)
        .map((f) => contact(f))
        .join("") +
      btn(
        t("Manage friends", "Thêm bạn") + "<span data-requests></span>",
        "social.open()",
        "green",
      )
    );
  }
  function paint() {
    if ($("#chatPanel")) $("#chatPanel").innerHTML = inbox();
    if ($("#chatBadge")) $("#chatBadge").outerHTML = unread();
    if ($("#friendPanel")) $("#friendPanel").innerHTML = panel();
    if ($("#friendRows")) $("#friendRows").innerHTML = rows();
    const n = state?.friends.filter((f) => !f.accepted && !f.outgoing).length;
    document
      .querySelectorAll("[data-requests]")
      .forEach((el) => (el.textContent = n ? " (" + n + ")" : ""));
    if (state)
      document
        .querySelectorAll("[data-wallet]")
        .forEach((el) => (el.textContent = coinAmount(state.balance)));
    const inv = state?.invites.find((v) => !hidden.has(v.code));
    const old = $("#quickInvite");
    if (!inv || online.active || match) {
      old?.remove();
      return;
    }
    if (old?.dataset.code === inv.code) return;
    old?.remove();
    const box = document.createElement("div");
    box.id = "quickInvite";
    box.dataset.code = inv.code;
    box.innerHTML =
      "@" +
      inv.username +
      t(" invited you to ", " mời bạn chơi ") +
      (inv.game === "phom"
        ? "Phỏm · " + coinAmount(inv.stake) + t(" coins", " xu")
        : inv.game === "tienlen"
          ? "Tiến lên miền Nam · " + coinAmount(inv.stake) + t(" coins", " xu")
          : inv.game === "sam"
            ? "Sâm lốc · " + coinAmount(inv.stake) + t(" coins/card", " xu/lá")
            : city()) +
      " " +
      btn(t("Join", "Vào bàn"), "social.join(true)", "green") +
      btn("×", "social.join(false)");
    document.body.append(box);
  }
  function join(yes) {
    const code = $("#quickInvite").dataset.code;
    hidden.add(code);
    paint();
    if (yes) online.enter(code);
  }
  function expirePreviews() {
    clearTimeout(previewTimer);
    let next = Infinity;
    for (const f of state.friends) {
      if (!f.preview) continue;
      const left = f.sentAt + friendChat.lifetime - Date.now() - state.offset;
      if (left <= 0) {
        f.preview = null;
        f.unread = false;
      } else next = Math.min(next, left);
    }
    if (Number.isFinite(next))
      previewTimer = setTimeout(expirePreviews, next + 1);
    paint();
  }
  async function refresh() {
    if (!account) return;
    const version = ++epoch;
    try {
      const data = await accountRequest("social");
      if (version === epoch) {
        state = data;
        state.offset = data.now - Date.now();
        expirePreviews();
      }
    } catch (e) {
      if (version === epoch && e.message === "expired") {
        presence.expire();
      }
    }
  }
  function reset() {
    epoch++;
    friendChat.close();
    state = null;
    hidden.clear();
    clearTimeout(previewTimer);
    clearInterval(poll);
    $("#quickInvite")?.remove();
    if (account) {
      refresh();
      poll = setInterval(refresh, 5000);
    }
  }
  function open() {
    if (!account && !online.code) return login();
    pop(
      online.code ? t("Invite friends", "Mời bạn bè") : label(),
      (online.code
        ? btn(
            icon("copy") + t("Copy invite link", "Sao chép liên kết mời"),
            "modal.close();online.copy()",
            "green",
          )
        : "") +
        (account
          ? `<form class="friendSearch" onsubmit="event.preventDefault();social.act('add',this.elements.handle.value.trim())"><input name="handle" maxlength="16" placeholder="${t("Username", "Tên đăng nhập")}" required><button>${t("Add", "Kết bạn")}</button></form><div id="friendRows">${rows()}</div><div id="friendNote" role="status"></div>`
          : "<p>" +
            t(
              "Sign in before joining to invite friends directly.",
              "Đăng nhập trước khi vào phòng để mời nhanh bạn bè.",
            ) +
            "</p>"),
    );
    refresh();
  }
  async function act(action, username) {
    let note = "";
    try {
      if (action === "invite") {
        await accountRequest("invite", { username, code: online.code });
        note = t("Invitation sent", "Đã gửi lời mời") + " · @" + username;
      } else {
        await accountRequest("friend", { username, action });
        await refresh();
      }
    } catch (e) {
      note =
        e.message === "username"
          ? t("Check the username.", "Kiểm tra lại tên đăng nhập.")
          : e.message === "invite"
            ? t("Room full or closed.", "Phòng đã đầy hoặc đã đóng.")
            : accountError(e);
    }
    if ($("#friendNote")) $("#friendNote").textContent = note;
  }
  function gift() {
    sfx.enable();
    pop(
      t("Redeem code", "Nhập giftcode"),
      `<form id="giftForm"><input placeholder="Giftcode" name="code" required maxlength="32"><p role="status"></p><button class="green">${t("Redeem", "Nhận xu")}</button></form>`,
    );
    const form = $("#giftForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const { amount } = await accountRequest("gift", {
          code: form.elements.code.value,
        });
        form.querySelector("p").textContent =
          "+" + coinAmount(amount) + t(" coins", " xu");
        form.reset();
        sfx.play("coins");
        refresh();
      } catch (err) {
        form.querySelector("p").textContent =
          err.message === "ended"
            ? t("Code expired.", "Mã đã hết hạn.")
            : err.message === "exhausted"
              ? t("No claims left.", "Đã hết lượt nhận trên toàn hệ thống.")
              : err.message === "claimed"
                ? t(
                    "Account limit reached.",
                    "Tài khoản đã hết lượt nhận mã này.",
                  )
                : err.message === "gift"
                  ? t("Invalid code.", "Mã không hợp lệ.")
                  : accountError(err);
      }
    };
  }
  return {
    get balance() {
      return state?.balance;
    },
    refresh,
    reset,
    panel,
    inbox,
    unread,
    chat,
    wallet,
    act,
    open,
    gift,
    join,
  };
})();
