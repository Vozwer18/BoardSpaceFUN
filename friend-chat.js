// Private lobby conversations are separate from the public in-game chat.
const friendChat = (() => {
  const lifetime = 72 * 60 * 60 * 1000;
  let current;
  function close() {
    current?.close();
  }
  function open(friend) {
    close();
    modal.close();
    const { username } = friend;
    const box = document.createElement("dialog");
    current = box;
    box.className = "privateChat";
    box.setAttribute("aria-labelledby", "privateName");
    box.innerHTML = `
      <div class="privateHeading">
        ${face(friend.avatar)}
        <div id="privateName">${clean(friend.name)}<small>@${username}</small></div>
        <button aria-label="${t("Close", "Đóng")}">×</button>
      </div>
      <div class="privatePolicy">${t("Messages are automatically deleted after 3 days.", "Tin nhắn tự động xóa sau 3 ngày.")}</div>
      <div class="privateScroll">
        <button class="earlier" hidden>${t("Earlier messages", "Xem tin cũ hơn")}</button>
        <div role="log"></div>
        <p hidden>${icon("messages-square")}${t("Say hello to ", "Gửi lời chào đến ")}${clean(friend.name)}!</p>
      </div>
      <div role="status"></div>
      <form><input required autocomplete="off" maxlength="500" placeholder="${t("Write a message…", "Nhập tin nhắn…")}" aria-label="${t("Message", "Tin nhắn")}">
        <button class="green">${t("Send", "Gửi")}</button></form>`;
    document.body.append(box);
    const area = box.querySelector(".privateScroll"),
      log = box.querySelector('[role="log"]'),
      earlier = box.querySelector(".earlier"),
      empty = box.querySelector("p"),
      status = box.querySelector('[role="status"]'),
      form = box.querySelector("form"),
      input = box.querySelector("input"),
      send = form.querySelector("button");
    const format = new Intl.DateTimeFormat(vi ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    let poll,
      expiry,
      pending = false,
      reload = false,
      offset = 0;
    const active = () => box.open && current === box;
    function prune() {
      clearTimeout(expiry);
      const now = Date.now() + offset;
      while (log.firstChild && Number(log.firstChild.dataset.until) <= now)
        log.firstChild.remove();
      empty.hidden = !!log.firstChild;
      if (log.firstChild)
        expiry = setTimeout(
          prune,
          Number(log.firstChild.dataset.until) - now + 1,
        );
      else earlier.hidden = true;
    }
    function bubble(message) {
      const entry = document.createElement("div");
      entry.className = message.mine ? "mine" : "theirs";
      entry.dataset.id = message.id;
      entry.dataset.until = message.sentAt + lifetime;
      entry.textContent = message.text;
      const time = document.createElement("time");
      time.textContent = format.format(message.sentAt);
      entry.append(time);
      return entry;
    }
    function failed(error) {
      if (!active()) return;
      if (error.message === "expired") return presence.expire();
      if (error.message === "friends" || error.message === "username") {
        close();
        social.refresh();
        return;
      }
      status.textContent =
        error.message === "message"
          ? t("Enter 1–500 characters.", "Nhập từ 1 đến 500 ký tự.")
          : accountError(error);
    }
    async function load(older = false) {
      if (!active() || document.hidden) return;
      if (pending) {
        reload = true;
        return;
      }
      pending = true;
      earlier.disabled = true;
      const before = older ? log.firstChild?.dataset.id : undefined;
      const after = older ? undefined : log.lastChild?.dataset.id;
      try {
        const data = await accountRequest("messages", {
          username,
          before,
          after,
        });
        if (!active()) return;
        offset = data.now - Date.now();
        const atEnd =
          area.scrollHeight - area.scrollTop - area.clientHeight < 45;
        const height = area.scrollHeight;
        const entries = data.messages.map(bubble);
        if (before) log.prepend(...entries);
        else log.append(...entries);
        if (!after) earlier.hidden = !data.more;
        else if (data.more) reload = true;
        prune();
        if (before) area.scrollTop += area.scrollHeight - height;
        else if (!after || atEnd || data.messages.some((m) => m.mine))
          area.scrollTop = area.scrollHeight;
        if (entries.length) social.refresh();
        if (status.dataset.offline) {
          status.textContent = "";
          delete status.dataset.offline;
        }
      } catch (error) {
        status.dataset.offline = "1";
        failed(error);
      } finally {
        pending = false;
        earlier.disabled = false;
        if (reload) {
          reload = false;
          load();
        }
      }
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || send.disabled) return;
      send.disabled = true;
      input.readOnly = true;
      status.textContent = "";
      try {
        await accountRequest("message", { username, text });
        if (!active()) return;
        input.value = "";
        load();
      } catch (error) {
        failed(error);
      } finally {
        input.readOnly = false;
        send.disabled = false;
        if (active()) input.focus();
      }
    };
    earlier.onclick = () => load(true);
    box.querySelector("button").onclick = close;
    const resume = () => {
      if (!document.hidden) {
        prune();
        load();
      }
    };
    document.addEventListener("visibilitychange", resume);
    box.onclose = () => {
      clearInterval(poll);
      clearTimeout(expiry);
      document.removeEventListener("visibilitychange", resume);
      if (current === box) current = null;
      box.remove();
    };
    box.showModal();
    input.focus();
    load();
    poll = setInterval(() => load(), 2500);
  }
  return { open, close, lifetime };
})();
