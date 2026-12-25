// One voice connection per device. It survives the lobby and board redraws.
const voice = (() => {
  const panel = $("#voicePanel");
  let session = null,
    message = "",
    draftCode = "",
    draftName = "";
  const paths = {
    mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',
    silent:
      '<path d="M3 3l18 18M9 9v3a3 3 0 0 0 5 2M15 10V5a3 3 0 0 0-5.8-1M5 10v2a7 7 0 0 0 11 5.8M19 14v-4M12 19v3"/>',
    headphones:
      '<path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="13" width="5" height="8" rx="2"/><rect x="16" y="13" width="5" height="8" rx="2"/>',
    speaker: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9q3 3 0 6M19 6q6 6 0 12"/>',
    quiet: '<path d="M3 9h4l6-5v16l-6-5H3zM17 9l5 6m0-6-5 6"/>',
  };
  const glyph = (key) =>
    '<svg class="voiceIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">' +
    paths[key] +
    "</svg>";
  const title = () => t("Voice chat", "Phòng thoại");
  const micLabel = (s) =>
    s.pending
      ? t("Cancel", "Hủy")
      : s.stream
        ? t("Mute mic", "Tắt mic")
        : t("Turn on mic", "Bật mic");
  const micIcon = (s) => glyph(s.stream ? "mic" : "silent");
  function headerButtons() {
    const s = session;
    const main =
      '<button class="voiceOpen' +
      (s?.code ? " connected" : "") +
      '" aria-label="' +
      title() +
      '" title="' +
      title() +
      '" onclick="voice.open()">' +
      glyph("headphones") +
      "<span>" +
      title() +
      "</span>" +
      (s?.code
        ? " <small>" + s.members.length + "</small>"
        : message
          ? " !"
          : "") +
      "</button>";
    if (!s?.code) return main;
    return (
      main +
      '<button class="quickMic ' +
      (s.stream ? "live" : "") +
      '" title="' +
      micLabel(s) +
      '" aria-label="' +
      micLabel(s) +
      '" onclick="voice.toggleMic()">' +
      micIcon(s) +
      "</button>"
    );
  }
  function refresh() {
    const controls = $("#voiceControls");
    if (controls) controls.innerHTML = headerButtons();
    if (panel.open) render();
  }
  function render() {
    const s = session;
    let content;
    if (!s && online.active) {
      content =
        '<p class="voiceHint">' +
        t(
          "Only players in this game room can listen. Your microphone starts muted.",
          "Chỉ người trong phòng chơi này mới có thể nghe. Mic sẽ tắt khi bạn vào.",
        ) +
        "</p>" +
        btn(
          t("Join voice chat", "Vào phòng thoại"),
          "voice.connect(false)",
          "green joinAudio",
        );
    } else if (!s) {
      content =
        '<form id="voiceForm"><label>' +
        t("Your name", "Tên của bạn") +
        '<input id="voiceName" maxlength="24" required autocomplete="nickname" value="' +
        clean(draftName) +
        '"></label>' +
        "<label>" +
        t("Voice room code", "Mã phòng thoại") +
        '<input id="voiceCode" maxlength="13" autocomplete="off" autocapitalize="characters" placeholder="ABCDE-FG234" value="' +
        clean(draftCode) +
        '"></label>' +
        '<button class="green" type="submit">' +
        t("Join voice room", "Vào phòng thoại") +
        "</button>" +
        '<button type="button" onclick="voice.connect(true)">' +
        t("Create voice room", "Tạo phòng thoại") +
        "</button></form>" +
        '<p class="voiceHint">' +
        t(
          "Join with your mic off. Voice rooms connect up to 6 devices. The board stays local.",
          "Khi vào phòng, mic sẽ tắt. Tối đa 6 thiết bị có thể trò chuyện. Bàn cờ vẫn chơi trên một thiết bị.",
        ) +
        "</p>";
    } else if (!s.code) {
      content =
        "<p>" +
        t("Connecting…", "Đang kết nối…") +
        "</p>" +
        btn(t("Cancel", "Hủy"), "voice.leave()");
    } else {
      content =
        (online.active
          ? '<p class="voiceHint">' +
            t(
              "Voice chat with players in this room",
              "Trò chuyện với người chơi cùng phòng",
            ) +
            "</p>"
          : '<div class="voiceInvite"><strong>' +
            s.code.slice(0, 5) +
            "-" +
            s.code.slice(5) +
            "</strong>" +
            btn(
              icon("copy") + t("Copy link", "Chép liên kết"),
              "voice.copyInvite()",
            ) +
            "</div>" +
            '<p class="voiceHint">' +
            t(
              "Anyone with this code can listen. Only share it with your group.",
              "Ai có mã đều có thể nghe. Chỉ chia sẻ mã với nhóm của bạn.",
            ) +
            "</p>") +
        '<div class="voiceRoster">' +
        s.members
          .map((p) => {
            const self = p.id === s.id;
            return (
              '<div data-peer="' +
              p.id +
              '"><span class="voiceAvatar">' +
              clean(Array.from(p.name)[0].toUpperCase()) +
              "</span><strong>" +
              clean(p.name) +
              (self ? t(" (you)", " (bạn)") : "") +
              "</strong>" +
              glyph(p.mic ? "mic" : "silent") +
              "</div>"
            );
          })
          .join("") +
        "</div>" +
        '<div class="voiceActions">' +
        btn(
          micIcon(s) + micLabel(s),
          "voice.toggleMic()",
          s.stream ? "live" : "green",
        ) +
        btn(
          glyph(s.quiet ? "quiet" : "speaker") +
            (s.quiet ? t("Sound on", "Bật loa") : t("Sound off", "Tắt loa")),
          "voice.toggleSound()",
        ) +
        "</div>" +
        btn(
          t("Leave voice room", "Rời phòng thoại"),
          "voice.leave()",
          "voiceLeave",
        );
    }
    panel.innerHTML =
      btn("×", "document.getElementById('voicePanel').close()", "close") +
      "<h1>" +
      glyph("headphones") +
      title() +
      "</h1>" +
      content +
      '<div id="voiceMessage" role="status">' +
      message +
      "</div>";
    if (!s && !online.active)
      $("#voiceForm").onsubmit = (e) => {
        e.preventDefault();
        connect(false);
      };
  }
  function open(code = "") {
    if (!session) {
      draftName ||= user.trim() || t("Guest", "Khách");
      if (code) draftCode = code;
    }
    render();
    if (!panel.open) panel.showModal();
  }
  async function copyInvite() {
    const s = session;
    if (!s?.code) return;
    try {
      await navigator.clipboard.writeText(
        location.origin + location.pathname + "#voice=" + s.code,
      );
      if (session === s)
        $("#voiceMessage").textContent = t(
          "Invite link copied",
          "Đã sao chép liên kết mời",
        );
    } catch {
      if (session === s)
        $("#voiceMessage").textContent = t(
          "Share the room code above",
          "Hãy gửi mã phòng ở trên",
        );
    }
  }
  function connect(create) {
    if (session) return;
    const game = online.audio;
    if (!game) {
      draftName = $("#voiceName").value.trim();
      draftCode = $("#voiceCode").value.toUpperCase().replace(/[\s-]/g, "");
      if (!draftName) {
        $("#voiceName").focus();
        return;
      }
      if (!create && !/^[A-HJ-NP-Z2-9]{10}$/.test(draftCode)) {
        $("#voiceMessage").textContent = t(
          "Enter a 10-character room code.",
          "Nhập mã phòng gồm 10 ký tự.",
        );
        return;
      }
    }
    message = "";
    if (!window.isSecureContext || !window.AudioContext || !window.WebSocket) {
      message = t(
        "Use a browser with audio support on HTTPS or localhost.",
        "Cần trình duyệt hỗ trợ âm thanh và kết nối HTTPS hoặc localhost.",
      );
      return refresh();
    }
    const code = game ? game.game : create ? "" : draftCode;
    const s = (session = { members: [], tracks: new Map(), quiet: false });
    refresh();
    try {
      const ctx = (s.ctx = new AudioContext({ latencyHint: "interactive" }));
      ctx.resume().catch(() => {
        if (session === s)
          leave(t("Cannot play audio.", "Không phát được âm thanh."));
      });
      s.output = ctx.createGain();
      s.output.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      const socket = (s.socket = new WebSocket(
        new URL("/voice", location.href).href.replace(/^http/, "ws"),
      ));
      socket.binaryType = "arraybuffer";
      socket.onopen = () => {
        if (session === s)
          socket.send(JSON.stringify(game || { name: draftName, code }));
      };
      socket.onmessage = (e) => {
        if (session !== s) return;
        if (typeof e.data !== "string") return receive(s, e.data);
        const update = JSON.parse(e.data);
        clearTimeout(s.timeout);
        s.code = update.code;
        s.id = update.self;
        s.members = update.members;
        for (const [id, track] of s.tracks) {
          if (!s.members.some((p) => p.id === id && p.mic)) {
            track.gain.disconnect();
            s.tracks.delete(id);
          }
        }
        refresh();
      };
      socket.onclose = (e) => {
        if (session !== s) return;
        if (s.code?.length === 10) draftCode = s.code;
        leave(
          e.code === 4004
            ? t(
                "Room not found or closed.",
                "Phòng không tồn tại hoặc đã đóng.",
              )
            : e.code === 4006
              ? t("Voice room is full.", "Phòng thoại đã đầy.")
              : t(
                  "Voice server disconnected. Please rejoin.",
                  "Mất kết nối máy chủ thoại. Hãy vào lại phòng.",
                ),
        );
      };
      s.timeout = setTimeout(() => {
        if (session === s)
          leave(t("Connection timed out.", "Kết nối quá hạn."));
      }, 10000);
    } catch {
      leave(
        t("Cannot connect to voice chat.", "Không kết nối được phòng thoại."),
      );
    }
  }
  function showActivity(id, samples) {
    if (!samples.some((n) => n > 900 || n < -900)) return;
    const headerButton = $("#voiceControls .connected");
    if (headerButton) {
      headerButton.classList.add("speaking");
      clearTimeout(headerButton.activity);
      headerButton.activity = setTimeout(
        () => headerButton.classList.remove("speaking"),
        330,
      );
    }
    if (!panel.open) return;
    const row = panel.querySelector('[data-peer="' + id + '"]');
    if (row) {
      row.classList.add("speaking");
      clearTimeout(row.activity);
      row.activity = setTimeout(() => row.classList.remove("speaking"), 330);
    }
  }
  function receive(s, packet) {
    if (packet.byteLength !== 641 || s.ctx.state !== "running") return;
    const id = new Uint8Array(packet)[0];
    const samples = new Int16Array(packet.slice(1));
    showActivity(id, samples);
    if (s.quiet) return;
    const ctx = s.ctx;
    let track = s.tracks.get(id);
    if (!track) {
      track = { next: 0, gain: ctx.createGain() };
      track.gain.connect(s.output);
      s.tracks.set(id, track);
    }
    // Keep a short per-speaker jitter buffer. Drop delayed bursts instead of
    // building up seconds of audio when rendering stalls.
    const now = ctx.currentTime;
    if (track.next > now + 0.2) return;
    if (track.next < now + 0.005) track.next = now + 0.06;
    const buffer = ctx.createBuffer(1, samples.length, 16000);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(track.gain);
    source.start(track.next);
    track.next += buffer.duration;
  }
  function stopMic(s) {
    s.pending = null;
    s.capture?.disconnect();
    s.source?.disconnect();
    if (s.capture) s.capture.port.onmessage = null;
    s.stream?.getTracks().forEach((track) => track.stop());
    s.capture = s.source = s.stream = null;
    if (s.socket?.readyState === 1)
      s.socket.send(JSON.stringify({ mic: false }));
  }
  async function toggleMic() {
    const s = session;
    if (!s?.code) return;
    message = "";
    if (s.stream || s.pending) {
      stopMic(s);
      return refresh();
    }
    const request = (s.pending = {});
    refresh();
    try {
      await s.ctx.resume();
      if (s.pending !== request) return;
      if (!navigator.mediaDevices?.getUserMedia || !s.ctx.audioWorklet)
        throw Error("Unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (s.pending !== request) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      s.stream = stream;
      const track = stream.getAudioTracks()[0];
      track.onended = () => {
        if (session !== s || s.stream !== stream) return;
        stopMic(s);
        message = t("Microphone disconnected.", "Mic đã ngắt kết nối.");
        refresh();
      };
      s.module ??= s.ctx.audioWorklet.addModule("voice-capture.js");
      await s.module;
      if (s.pending !== request) return;
      s.source = s.ctx.createMediaStreamSource(stream);
      s.capture = new AudioWorkletNode(s.ctx, "voice-capture");
      s.capture.port.onmessage = (e) => {
        if (
          s.stream !== stream ||
          s.socket.readyState !== 1 ||
          s.socket.bufferedAmount > 6400
        )
          return;
        s.socket.send(e.data);
        showActivity(s.id, new Int16Array(e.data));
      };
      s.source.connect(s.capture).connect(s.ctx.destination);
      s.socket.send(JSON.stringify({ mic: true }));
      s.pending = null;
      refresh();
    } catch (error) {
      if (s.pending !== request) return;
      stopMic(s);
      s.module = null;
      message =
        error.name === "NotAllowedError"
          ? t(
              "Allow microphone access in browser settings. You can still listen.",
              "Hãy cho phép dùng mic trong trình duyệt. Bạn vẫn có thể nghe.",
            )
          : t(
              "Microphone unavailable. You can still listen.",
              "Không dùng được mic. Bạn vẫn có thể nghe.",
            );
      refresh();
      if (!panel.open) open();
    }
  }
  function toggleSound() {
    if (!session?.code) return;
    session.quiet = !session.quiet;
    session.output.gain.value = session.quiet ? 0 : 1;
    if (!session.quiet) session.ctx.resume().catch(() => {});
    refresh();
  }
  function leave(error = "") {
    const s = session;
    session = null;
    if (s) {
      clearTimeout(s.timeout);
      stopMic(s);
      s.socket?.close();
      s.ctx?.close().catch(() => {});
    }
    message = error;
    if (!error) {
      draftCode = draftName = "";
      panel.close();
    }
    refresh();
  }
  window.addEventListener?.("pagehide", () => leave());
  window.addEventListener?.("load", () => {
    const code = location.hash.match(/^#voice=([A-HJ-NP-Z2-9]{10})$/i)?.[1];
    if (code) {
      history.replaceState(null, "", location.pathname + location.search);
      menu();
      open(code);
    }
  });
  return {
    headerButtons,
    open,
    connect,
    leave,
    toggleMic,
    toggleSound,
    copyInvite,
  };
})();
