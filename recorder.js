const $ = (id) => document.getElementById(id);
const preview = $("preview");
const badge = $("badge");
const srcEl = $("src");
const timerEl = $("timer");
const startBtn = $("startBtn");
const stopBtn = $("stopBtn");
const errEl = $("err");
const grid = $("grid");
const sysToggle = $("sysToggle");
const micToggle = $("micToggle");

let stream = null;
let audioCtx = null;
let recorder = null;
let chunks = [];
let timerId = null;
let startTime = 0;
let recCount = 0;

function setToggle(el, on) {
  el.dataset.on = String(on);
  el.classList.toggle("on", on);
  el.querySelector(".pill").textContent = on ? "On" : "Off";
}
sysToggle.addEventListener("click", () => {
  if (recorder) return;
  setToggle(sysToggle, sysToggle.dataset.on !== "true");
});
micToggle.addEventListener("click", () => {
  if (recorder) return;
  setToggle(micToggle, micToggle.dataset.on !== "true");
});

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function showError(msg) {
  errEl.textContent = msg;
  errEl.style.display = msg ? "block" : "none";
}

function pickMime() {
  const list = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return list.find((t) => MediaRecorder.isTypeSupported(t)) || "video/webm";
}

function cleanup() {
  if (timerId) { clearInterval(timerId); timerId = null; }
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
  preview.srcObject = null;
  badge.style.display = "none";
  srcEl.style.display = "none";
  startBtn.disabled = false;
  stopBtn.disabled = true;
}

async function start() {
  showError("");
  const wantSys = sysToggle.dataset.on === "true";
  const wantMic = micToggle.dataset.on === "true";

  try {
    const display = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 30 },
        width: { ideal: 1920, max: 1920 },
        height: { ideal: 1080, max: 1080 },
      },
      audio: wantSys,
    });

    const videoTrack = display.getVideoTracks()[0];
    // Cap to 1080p if the source is larger.
    try {
      await videoTrack.applyConstraints({ width: { max: 1920 }, height: { max: 1080 } });
    } catch (_) {}

    srcEl.textContent = "🔒 " + (videoTrack.label || "Selected screen");
    srcEl.style.display = "flex";

    // Build the final stream: screen video + mixed audio.
    const tracks = [videoTrack];
    const sysAudio = display.getAudioTracks();
    let micStream = null;
    if (wantMic) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      } catch (e) {
        showError("Microphone unavailable — recording without mic.");
      }
    }

    const audioSources = [];
    if (sysAudio.length) audioSources.push(new MediaStream(sysAudio));
    if (micStream) audioSources.push(micStream);

    if (audioSources.length === 1) {
      audioSources[0].getAudioTracks().forEach((t) => tracks.push(t));
    } else if (audioSources.length > 1) {
      // Mix multiple audio sources into one track.
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      audioSources.forEach((s) => audioCtx.createMediaStreamSource(s).connect(dest));
      dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
    }

    stream = new MediaStream(tracks);
    preview.srcObject = display;
    preview.play().catch(() => {});

    videoTrack.addEventListener("ended", stop);

    const mimeType = pickMime();
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8_000_000,
    });
    chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      addRecording(blob, Math.round((Date.now() - startTime) / 1000));
      micStream?.getTracks().forEach((t) => t.stop());
      recorder = null;
      cleanup();
    };

    recorder.start(1000);
    startTime = Date.now();
    badge.style.display = "flex";
    timerEl.textContent = "00:00";
    timerId = setInterval(() => {
      timerEl.textContent = fmt(Math.round((Date.now() - startTime) / 1000));
    }, 250);

    startBtn.disabled = true;
    stopBtn.disabled = false;
  } catch (err) {
    cleanup();
    if (err && err.name === "NotAllowedError") {
      showError("Screen selection was cancelled.");
    } else {
      showError(err?.message || "Could not start recording.");
    }
  }
}

function stop() {
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

function addRecording(blob, duration) {
  recCount += 1;
  const url = URL.createObjectURL(blob);
  const label = `Recording ${recCount}`;
  const card = document.createElement("div");
  card.className = "rec";
  card.innerHTML = `
    <video src="${url}" controls></video>
    <div class="meta">
      <div class="info">${label}<br><small>${fmt(duration)} · ${new Date().toLocaleTimeString()}</small></div>
      <button class="dl">Download</button>
    </div>`;
  card.querySelector(".dl").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${label.replace(/\s+/g, "-").toLowerCase()}.webm`;
    a.click();
  });
  grid.prepend(card);
}

startBtn.addEventListener("click", start);
stopBtn.addEventListener("click", stop);
window.addEventListener("beforeunload", () => stream?.getTracks().forEach((t) => t.stop()));
