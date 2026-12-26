const $ = (q) => document.querySelector(q),
  main = $("main"),
  modal = $("dialog"),
  db = localStorage;
let vi = db.lang === "vi",
  user = db.player || "",
  pic =
    Number.isInteger(+db.pic) && +db.pic >= 0 && +db.pic < 16 ? +db.pic : -1,
  screenView,
  match;
const t = (a, b) => (vi ? b : a),
  icon = (n) => '<i style="--icon:url(assets/' + n + '.svg)"></i>',
  logo = '<img class="logo" src="assets/chonxinchao.webp" alt="">',
  btn = (label, action, cls = "") =>
    '<button class="' +
    cls +
    '" onclick="' +
    action +
    '">' +
    label +
    "</button>",
  cover = (id) =>
    '<span class="cover" style="background-position:' +
    ((id % 4) * 100) / 3 +
    "% " +
    (Math.floor(id / 4) * 100) / 3 +
    '%"></span>',
  face = (id) =>
    id < 0
      ? '<span class="avatar blank">' + icon("user-round") + "</span>"
      : `<span class="avatar"><img src="assets/2.webp" alt="" draggable="false" style="left:-${(id % 4) * 100}%;top:-${Math.floor(id / 4) * 100}%" onerror="this.hidden=true"></span>`,
  player = () => clean(user) || t("Guest", "Khách"),
  city = () => t("City Fortune", "Cờ tỷ phú"),
  loginText = () => t("Login", "Đăng nhập"),
  edit = () => t("Edit profile", "Sửa hồ sơ"),
  settings = () => icon("settings") + t("Settings", "Cài đặt");
function pop(title, body) {
  modal.innerHTML =
    btn("×", "modal.close()", "close") + "<h1>" + title + "</h1>" + body;
  modal.showModal();
}
function soon(name) {
  pop(
    name,
    "<p>" +
      t("Coming soon", "Sắp ra mắt") +
      "</p>" +
      btn("OK", "modal.close()", "green"),
  );
}
// Keep the dialogs inside the fullscreen element. On mobile browsers without
// the API, the same layout still uses all available viewport space.
const boardView = (() => {
  const root = document.documentElement;
  const native = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  const active = () => root.classList.contains("boardOnly");
  const label = () =>
    active()
      ? t("Exit fullscreen", "Thu nhỏ")
      : t("Fullscreen", "Toàn màn hình");
  function set(on) {
    root.classList.toggle("boardOnly", on);
    const button = $(".boardSize");
    if (button) {
      button.title = label();
      button.setAttribute("aria-label", label());
      button.setAttribute("aria-pressed", String(on));
    }
  }
  function exit() {
    if (!root?.classList?.contains("boardOnly")) return;
    set(false);
    if (native() === root) {
      const leave = document.exitFullscreen || document.webkitExitFullscreen;
      leave?.call(document)?.catch(() => {});
    }
  }
  async function toggle() {
    if (active()) return exit();
    set(true);
    const enter = root.requestFullscreen || root.webkitRequestFullscreen;
    if (enter && !native()) {
      try {
        await enter.call(root);
      } catch {
        /* Viewport fallback is already active. */
      }
    }
  }
  for (const event of ["fullscreenchange", "webkitfullscreenchange"]) {
    document.addEventListener?.(event, () => {
      if (!native() && active()) set(false);
    });
  }
  document.addEventListener?.("keydown", (e) => {
    if (e.key === "Escape" && !native() && !$("dialog[open]")) exit();
  });
  function buttons(game = "city") {
    const leave = t("Exit game", "Thoát ván");
    return (
      (game ? tableChat.buttons(game) : "") +
      `<button class="boardSize" title="${label()}" aria-label="${label()}" aria-pressed="${active()}" onclick="boardView.toggle()"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="expand" d="M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15"/><path class="shrink" d="M3 9H9V3 M15 3V9H21 M21 15H15V21 M9 21V15H3"/></svg></button>
    <button class="boardExit" aria-label="${leave}" title="${leave}" onclick="boardView.leaveGame()">${icon("door-open")}<span>${t("Exit", "Thoát")}</span></button>`
    );
  }
  function leaveGame() {
    if (online.active) return online.exit();
    pop(
      t("Leave match?", "Rời ván chơi?"),
      btn(t("Stay", "Ở lại"), "modal.close()") +
        " " +
        btn(t("Exit", "Thoát"), "home()", "green"),
    );
  }
  return { buttons, exit, toggle, leaveGame };
})();
function header(game = false) {
  document.documentElement.lang = vi ? "vi" : "en";
  $("header").innerHTML =
    btn(
      logo + "Chốn xin chào&nbsp;<b>Play!</b>",
      online.active ? "online.exit()" : "home()",
      "brand",
    ) +
    (game
      ? "<strong>" +
        (sam.active
          ? icon("spade") + sam.title()
          : icon("building-2") + city()) +
        '</strong><div id="voiceControls">' +
        voice.headerButtons() +
        "</div>" +
        btn(settings(), "options()") +
        btn(
          icon("door-open") + t("Exit game", "Thoát"),
          online.active ? "online.exit()" : "home()",
          "headerExit",
        )
      : '<label class="search">' +
        icon("search") +
        '<input type="search" placeholder="' +
        t("Find a game", "Tìm trò chơi") +
        '" oninput="catalog(this.value)"></label>' +
        btn(face(pic) + player(), "profile()", "identity") +
        btn(edit(), "profile()"));
}
const games = [
  "City Fortune",
  "Chess",
  "Checkers",
  "Go",
  "Solitaire",
  "Hearts",
  "Rummy",
  "Crazy Eights",
  "Dominoes",
  "Dice Party",
  "Four in a Row",
  "Word Party",
  "Sudoku",
  "Tile Match",
  "Sliding Puzzle",
  "Logic Grid",
];
const names = [
  "Cờ tỷ phú",
  "Cờ vua",
  "Cờ đam",
  "Cờ vây",
  "Xếp bài",
  "Bài Hearts",
  "Bài Rummy",
  "Crazy Eights",
  "Domino",
  "Xúc xắc",
  "Bốn hàng",
  "Ghép chữ",
  "Sudoku",
  "Ghép hình",
  "Trượt hình",
  "Ô logic",
];
function catalog(query = "") {
  let html = "";
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("đ", "d");
  ["chess-pawn", "spade", "dices", "puzzle"].forEach((n, k) => {
    let cards =
      k === 1 && norm("Sâm lốc Sam Loc").includes(norm(query.trim()))
        ? btn(
            sam.cover() + "<small>Online</small>Sâm lốc",
            "sam.menu('sam')",
            "tile live",
          )
        : "";
    if (k === 1 && norm("Phỏm Tá lả Phom").includes(norm(query.trim())))
      cards += btn(
        phomView.cover() + "<small>Online</small>Phỏm",
        "sam.menu('phom')",
        "tile live",
      );
    for (let i = k * 4; i < k * 4 + 4; i++)
      if (norm(games[i] + " " + names[i]).includes(norm(query.trim())))
        cards += btn(
          cover(i) +
            "<small>" +
            (i ? t("Coming soon", "Sắp ra mắt") : t("Play demo", "Chơi thử")) +
            "</small>" +
            t(games[i], names[i]),
          i ? "coming(" + i + ")" : "menu()",
          "tile" + (i ? "" : " live"),
        );
    if (cards)
      html +=
        "<section><h2>" +
        icon(n) +
        t(
          ["Board games", "Card games", "Casual games", "Puzzle games"][k],
          ["Cờ bàn", "Trò chơi bài", "Giải trí", "Giải đố"][k],
        ) +
        '</h2><div class="grid">' +
        cards +
        "</div></section>";
  });
  $("article").innerHTML =
    html || "<p>" + t("No games found", "Không tìm thấy trò chơi") + "</p>";
}
function coming(i) {
  soon(t(games[i], names[i]));
}
function languages() {
  return (
    '<div class="lang">' +
    btn("VI", "language(true)", vi ? "selected" : "") +
    btn("EN", "language(false)", vi ? "" : "selected") +
    "</div>"
  );
}
function language(v) {
  vi = v;
  db.lang = v ? "vi" : "en";
  modal.close();
  if (match) {
    header(true);
    match.paint();
  } else if (screenView) {
    header(true);
    screenView();
  } else home();
}
function options() {
  sfx.enable();
  pop(
    settings(),
    languages() +
      (online.active
        ? ""
        : '<label><input type="checkbox" ' +
          (db.fast === "yes" ? "checked" : "") +
          " onchange=\"db.fast=this.checked?'yes':'no'\"> " +
          t("Fast bot turns", "Tăng tốc lượt bot") +
          "</label><br>") +
      '<label><input type="checkbox" ' +
      (db.diceMotion !== "off" ? "checked" : "") +
      " onchange=\"db.diceMotion=this.checked?'on':'off'\"> " +
      t("Dice spin animation", "Hiệu ứng xoay xúc xắc") +
      "</label>" +
      `<div class="soundOptions">
        <label><input type="checkbox" ${db.sfx !== "off" ? "checked" : ""}
          onchange="sfx.setEnabled(this.checked);document.getElementById('sfxVolume').disabled=!this.checked;if(this.checked)sfx.play('stepA')">
          ${t("Sound effects", "Hiệu ứng âm thanh")}</label>
        <label for="sfxVolume">${t("Volume", "Âm lượng")} <output>${sfx.volume()}%</output></label>
        <input id="sfxVolume" type="range" min="0" max="100" step="5" value="${sfx.volume()}" ${db.sfx === "off" ? "disabled" : ""}
          oninput="sfx.setVolume(this.value);this.previousElementSibling.querySelector('output').value=this.value+'%'"
          onchange="sfx.play('stepA')">
      </div>`,
  );
}
function home() {
  boardView.exit();
  online.leave();
  sam.clear();
  voice.leave();
  screenView = null;
  stopMatch();
  modal.close();
  header();
  main.className = "hub";
  main.innerHTML =
    '<aside><div class="box">' +
    (user
      ? face(pic) +
        "<h2>" +
        player() +
        "</h2>" +
        (account
          ? "<p>@" + clean(account.username) + "</p>"
          : btn(loginText(), "login()", "green")) +
        btn(
          account
            ? t("Sign out", "Đăng xuất")
            : t("Leave guest mode", "Thoát khách"),
          "logout()",
        )
      : btn(loginText(), "login()", "green") +
        '<p class="line">' +
        t("or play as guest", "hoặc chơi khách") +
        '</p><form onsubmit="guest(event)"><input required maxlength="16" placeholder="' +
        t("Enter your name", "Nhập tên bạn") +
        '"><button>' +
        t("Continue as guest", "Chơi với tên này") +
        "</button></form>") +
    '</div><div class="box">' +
    social.wallet() +
    btn(
      icon("users-round") +
        t("Friends", "Bạn bè") +
        "<span data-requests></span>",
      "social.open()",
      "soft",
    ) +
    "</div><footer>" +
    languages() +
    btn(settings(), "options()") +
    '</footer></aside><article></article><aside class="social"><h2>' +
    icon("users-round") +
    t("Friends", "Bạn bè") +
    '</h2><div id="friendPanel">' +
    social.panel() +
    "</div>" +
    "<hr><h2>" +
    icon("messages-square") +
    t("Chat", "Trò chuyện") +
    '</h2><div class="illustration bubbles">' +
    icon("messages-square") +
    "</div>" +
    t(
      "Your private chats<br> appear here.",
      "Tin nhắn riêng sẽ<br> hiển thị ở đây.",
    ) +
    "</aside>";
  catalog();
}
let account = null;
async function accountRequest(action, data, meta) {
  const response = await fetch(
    "/api/" + action,
    data
      ? {
          method: "POST",
          keepalive: action === "activity",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  if (meta) {
    meta.reward = Number(response.headers.get("X-Daily-Reward"));
    meta.ttl = Number(response.headers.get("X-Session-Ms"));
    meta.resume = response.headers.get("X-Resume-Room");
    meta.active = response.headers.get("X-Active-Room");
  }
  return result;
}
function accountError(error) {
  const messages = {
    invalid: t(
      "Check username and password length.",
      "Kiểm tra tên đăng nhập và độ dài mật khẩu.",
    ),
    taken: t("Username already taken.", "Tên đăng nhập đã có người dùng."),
    credentials: t(
      "Incorrect username or password.",
      "Tên đăng nhập hoặc mật khẩu sai.",
    ),
    expired: t(
      "Session expired. Sign in again.",
      "Phiên đã hết hạn. Hãy đăng nhập lại.",
    ),
    busy: t("Try again in a minute.", "Vui lòng thử lại sau một phút."),
  };
  return (
    messages[error.message] ||
    t(
      "Account service unavailable. Guest play is available.",
      "Dịch vụ tài khoản chưa sẵn sàng. Bạn có thể chơi khách.",
    )
  );
}
function setAccount(value) {
  account = value;
  social.reset();
  user = account?.name ?? db.player ?? "";
  pic = account?.avatar ?? Number(db.pic || -1);
  if (!online.active && !screenView && !match && !modal.open) home();
}
async function logout() {
  presence.stop();
  if (account) {
    try {
      await accountRequest("logout", {});
      setAccount(null);
      presence.changed();
    } catch (error) {
      presence.check();
      pop(t("Sign out", "Đăng xuất"), accountError(error));
    }
    return;
  }
  user = "";
  pic = -1;
  save();
}
function save() {
  presence.guest(user);
  db.player = user;
  db.pic = pic;
  home();
}
function guest(e) {
  e.preventDefault();
  user = e.target.elements[0].value.trim();
  if (user) save();
}
function login(register = false) {
  const signup = t("Quick registration", "Đăng ký nhanh");
  const title = register ? signup : loginText();
  pop(
    logo + title,
    `<form id="accountForm">
    <label>${t("Username", "Tên đăng nhập")}
    <input name="username" autocomplete="username" maxlength="16" required pattern="[a-zA-Z0-9_]{3,16}" placeholder="${t("3–16 letters, digits or _", "3–16 ký tự A–Z, a–z, số hoặc _")}"></label>
    <label>${t("Password", "Mật khẩu")}
    <input name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register ? "new-password" : "current-password"}" placeholder="${t("At least 8 characters", "Tối thiểu 8 ký tự")}"></label>
    ${register ? "<label>" + t("Confirm password", "Xác nhận mật khẩu") + '<input name="confirm" required type="password" autocomplete="new-password" maxlength="128"></label>' : ""}
    <small role="alert"></small>
    <button class="green">${title}</button>
    <button type="button" onclick="login(${!register})">${register ? loginText() : signup}</button>
  </form>`,
  );
  const form = $("#accountForm");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const { username, password, confirm } = form.elements;
    const warning = form.querySelector("small");
    if (register && password.value !== confirm.value) {
      warning.textContent = t(
        "Passwords differ.",
        "Mật khẩu nhập lại chưa khớp.",
      );
      return;
    }
    if (!form.isConnected) return;
    const submit = form.querySelector(".green");
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const meta = {};
      const next = await accountRequest(
        register ? "register" : "login",
        {
          username: username.value,
          password: password.value,
        },
        meta,
      );
      form.reset();
      modal.close();
      setAccount(next);
      presence.watch();
      presence.changed();
      online.restore(meta);
      if (meta.reward) {
        online.notice(
          t("Daily login +", "Thưởng đăng nhập +") +
            coinAmount(meta.reward) +
            t(" coins", " xu"),
        );
        sfx.play("coins");
      }
    } catch (error) {
      warning.textContent = accountError(error);
    } finally {
      submit.disabled = false;
    }
  };
}
let chosen;
function profile() {
  chosen = pic;
  pop(
    logo + edit(),
    '<form onsubmit="update(event)"><div class="profile"><div><h2>' +
      t("Choose an avatar", "Chọn ảnh đại diện") +
      '</h2><div class="grid">' +
      Array.from(
        { length: 16 },
        (_, i) =>
          '<button type="button" class="portrait ' +
          (i === pic ? "picked" : "") +
          '" onclick="choose(this,' +
          i +
          ')" aria-label="Avatar ' +
          i +
          '">' +
          face(i) +
          "</button>",
      ).join("") +
      "</div></div><div><h2>" +
      t("Account information", "Thông tin cá nhân") +
      "</h2><label>" +
      t("Name", "Tên") +
      '<input required maxlength="16" value="' +
      clean(user) +
      '" placeholder="Player123"></label><p>' +
      (account
        ? t("Saved to your account.", "Lưu vào tài khoản của bạn.")
        : t("Saved on this device.", "Lưu trên thiết bị này.")) +
      "</p></div></div><hr>" +
      btn(t("Cancel", "Hủy"), "event.preventDefault();modal.close()") +
      ' <button class="green">' +
      t("Save changes", "Lưu thay đổi") +
      "</button></form>",
  );
}
function choose(el, i) {
  chosen = i;
  $(".picked")?.classList.remove("picked");
  el.classList.add("picked");
}
async function update(e) {
  e.preventDefault();
  if (account) {
    try {
      const next = await accountRequest("profile", {
        name: $("dialog input").value.trim(),
        avatar: chosen,
      });
      modal.close();
      setAccount({ ...account, ...next });
    } catch (error) {
      if (error.message === "expired") setAccount(null);
      pop(edit(), accountError(error));
    }
    return;
  }
  user = $("dialog input").value.trim();
  pic = chosen;
  save();
}

let count = 4,
  map = 0,
  teamSize = 1,
  minutes = 30,
  festivalCount = 3,
  cash = 5000,
  bonus = 500,
  mascot = 7;
const colors = [
  "#b92232",
  "#155ba5",
  "#188237",
  "#8b409e",
  "#c85b11",
  "#007f80",
];
const maps = () =>
  ["Europe", "Vietnam", "Magic World", "Ancient China"].map((m, i) =>
    t(m, ["Châu Âu", "Việt Nam", "Phép thuật", "Trung Hoa cổ"][i]),
  );
const money = (n) => currency(n, map);
function menu() {
  boardView.exit();
  online.leave();
  sam.clear();
  if (match || screenView === create) voice.leave();
  sfx.enable();
  screenView = menu;
  stopMatch();
  modal.close();
  header(true);
  main.className = "world";
  main.innerHTML =
    '<div class="menu">' +
    btn(icon("plus") + t("Create room", "Tạo phòng"), "create()") +
    btn(icon("door-open") + t("Join room", "Vào phòng"), "online.enter('')") +
    btn(icon("zap") + t("Quick match", "Chơi nhanh"), "start()") +
    '</div><div class="panel row stats">' +
    face(pic < 0 ? mascot : pic) +
    player() +
    "　🏆 " +
    t("Wins", "Thắng") +
    " " +
    (db.wins || 0) +
    "　·　" +
    t("Online & local", "Online và tại máy") +
    "</div>";
}

const teamLabel = (size) =>
  size === 1 ? t("Solo", "Cá nhân") : t("Team-up ", "Đội ") + size;
const teamName = (p) => t("Team ", "Đội ") + String.fromCharCode(65 + p.team);
function validRoom() {
  return new Set(roster().map((p) => p.team)).size >= 2;
}
function create() {
  screenView = create;
  main.innerHTML =
    '<div class="panel"><h1>' +
    t("Create room", "Tạo phòng") +
    '</h1><div class="row">' +
    icon("users-round") +
    t("Players", "Người chơi") +
    " " +
    [4, 5, 6]
      .map((n) =>
        btn(
          n,
          "count=" + n + ";resetSeats();create()",
          count === n ? "green" : "",
        ),
      )
      .join("") +
    '</div><div class="row modes">' +
    [1, 2, 3]
      .filter((n) => count % n === 0)
      .map((n) =>
        btn(
          teamLabel(n),
          "teamSize=" + n + ";create()",
          teamSize === n ? "green" : "",
        ),
      )
      .join("") +
    "</div><hr><label>" +
    t("Game duration", "Thời gian chơi") +
    ' <select class="duration" onchange="minutes=+this.value">' +
    durations
      .map(
        (n) =>
          '<option value="' +
          n +
          '" ' +
          (minutes === n ? "selected" : "") +
          ">" +
          n +
          t(" min", " phút") +
          "</option>",
      )
      .join("") +
    "</select></label><hr>" +
    t("Choose map", "Chọn bản đồ") +
    '<div class="grid maps">' +
    maps()
      .map((m, i) =>
        btn(
          '<span class="map" style="background-position:' +
            (i % 2) * 100 +
            "% " +
            Math.floor(i / 2) * 100 +
            '%"></span>' +
            m,
          "map=" + i + ";create()",
          map === i ? "green" : "",
        ),
      )
      .join("") +
    "</div>" +
    btn(t("Back", "Quay lại"), "menu()") +
    (window.models
      ? " " + btn(t("Buildings", "Công trình"), "gallery()")
      : "") +
    " " +
    btn(t("Play locally", "Chơi tại máy"), "lobby()") +
    " " +
    btn(
      t("Create online room", "Tạo phòng online"),
      "online.enter()",
      "green",
    ) +
    "</div>";
}
let seats;
function resetSeats() {
  teamSize = 1;
  seats = Array.from({ length: count }, (_, key) => ({ key, bot: key !== 0 }));
}
resetSeats();
function swap(i) {
  const j = seats.findIndex((p) => !p.key);
  [seats[i], seats[j]] = [seats[j], seats[i]];
  lobby();
}
function toggleSeat(i) {
  seats[i].bot = !seats[i].bot;
  lobby();
}
function changeBot(i) {
  const slot = seats[i];
  if (slot.key && slot.bot) slot.empty = !slot.empty;
  lobby();
}
function roster(includeEmpty = false) {
  return seats
    .map(({ key, bot, empty }, i) => {
      const id = key ? [0, 6, 4, 11, 8, 5][key] : mascot;
      return {
        key,
        empty,
        team: Math.floor(i / teamSize),
        bot,
        i,
        name: () =>
          !key
            ? player()
            : bot
              ? ["", "PandaLee", "LunaCat", "BunnyVale", "OwlRay", "Milo"][key]
              : t("Player ", "Người chơi ") + (key + 1),
        id,
        avatarId: key === 0 && pic >= 0 ? pic : id,
        ...playerStats(cash),
      };
    })
    .filter((p) => includeEmpty || !p.empty);
}
function lobby() {
  screenView = lobby;
  modal.close();
  main.innerHTML =
    '<div class="panel"><div class="row">' +
    maps()[map] +
    " · " +
    minutes +
    t(" min · ", " phút · ") +
    teamLabel(teamSize) +
    " · " +
    roster().length +
    "/" +
    count +
    " " +
    btn(
      icon("settings") + t("Game settings", "Cài đặt ván chơi"),
      "rules()",
      "green",
    ) +
    '</div><p class="hint">' +
    t(
      "Swap seats to change color. Tap Bot to add a local player.",
      "Đổi chỗ để đổi màu. Bấm Máy để thêm người chơi cùng thiết bị.",
    ) +
    '</p><div class="seats">' +
    roster(true)
      .map(
        (p, i) =>
          '<div class="seat" style="color:' +
          colors[i] +
          '">' +
          (teamSize > 1 ? '<b class="teamTag">' + teamName(p) + "</b>" : "") +
          (p.empty
            ? btn(
                "+ " + t("Add bot", "Thêm máy"),
                "changeBot(" + i + ")",
                "addBot",
              )
            : (p.key && p.bot
                ? btn("−", "changeBot(" + i + ")", "removeBot")
                : "") +
              face(p.avatarId) +
              p.name() +
              "<br>" +
              (p.key
                ? btn("⇄ " + t("Swap", "Đổi chỗ"), "swap(" + i + ")") +
                  " " +
                  btn(
                    p.bot ? t("Bot", "Máy") : t("Human", "Người"),
                    "toggleSeat(" + i + ")",
                  )
                : btn(
                    face(p.id) + t("Choose mascot", "Chọn linh vật"),
                    "selectMascot()",
                    "chooseMascot",
                  ))) +
          "</div>",
      )
      .join("") +
    "</div>" +
    btn(t("Back", "Quay lại"), "create()") +
    " " +
    (validRoom()
      ? btn(t("Start game", "Bắt đầu"), "start()", "green")
      : "<small>" +
        t("Add an opponent to start", "Thêm đối thủ để bắt đầu") +
        "</small>") +
    "</div>";
}
function selectMascot() {
  pop(
    t("Choose mascot", "Chọn linh vật"),
    '<div class="grid">' +
      Array.from({ length: 16 }, (_, i) =>
        btn(
          face(i),
          online.active
            ? "online.choose(" + i + ")"
            : "mascot=" + i + ";lobby()",
          "portrait" + (i === mascot ? " picked" : ""),
        ),
      ).join("") +
      "</div>",
  );
}
function saveRules(form) {
  cash = +form.elements.startCash.value;
  bonus = +form.elements.reward.value;
  festivalCount = +form.elements.festivals.value;
  for (const key of Object.keys(winOptions)) {
    const toggle = form.elements[key];
    if (!toggle.disabled) winOptions[key] = toggle.checked;
  }
  if (online.active) return online.save();
  lobby();
}
function rules() {
  pop(
    icon("settings") + t("Game settings", "Cài đặt ván chơi"),
    '<form class="rulesForm" onsubmit="event.preventDefault();saveRules(this)">' +
      [
        ["startCash", t("Starting money", "Vốn ban đầu"), 2000, 10000, cash],
        ["reward", t("Lap reward", "Thưởng mỗi vòng"), 300, 1000, bonus],
      ]
        .map(
          ([
            key,
            label,
            min,
            max,
            v,
          ]) => `<label>${label}<output>${money(v)}</output>
        <input type="range" name="${key}" min="${min}" max="${max}" step="100" value="${v}" oninput="this.previousElementSibling.value=money(+this.value)"></label>`,
        )
        .join("") +
      `<fieldset class="festivals"><legend>${t("Festival cities", "Thành phố tổ chức lễ hội")}</legend>
       <div>${[2, 3, 4, 5].map((n) => `<label><input type="radio" name="festivals" value="${n}" ${festivalCount === n ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>
       <p>${t("Randomly selected at the start of each game. Adds 50% of base rent.", "Chọn ngẫu nhiên đầu mỗi ván. Cộng 50% tiền thuê gốc.")}</p></fieldset>` +
      "<h3>" +
      t("Victory conditions", "Điều kiện thắng") +
      "</h3>" +
      Object.keys(winOptions)
        .map((key, i) => {
          const disabled = key === "resort" && map === 2;
          return `<label class="victory"><span class="crest">${["⌂⌂⌂", "▣▣▣", "☀"][i]}</span><span>${winLabels[key]()}<small>${disabled ? t("Unavailable in Magic World.", "Không áp dụng ở thế giới Phép thuật.") : winHints[key]()}</small></span><input type="checkbox" role="switch" name="${key}" ${disabled ? "disabled" : winOptions[key] ? "checked" : ""}></label>`;
        })
        .join("") +
      "<p>" +
      t(
        "The last player standing wins. When time runs out, highest net worth wins.",
        "Người còn lại cuối cùng thắng. Khi hết giờ, người có tổng tài sản cao nhất thắng.",
      ) +
      '</p><div class="row"><button type="button" onclick="modal.close()">' +
      t("Cancel", "Hủy") +
      '</button><button class="green">' +
      t("Save settings", "Lưu cài đặt") +
      "</button></div></form>",
  );
}
