
  /* =====================================================================
      1. CONFIGURATION, PRESETS & URL-HASH STATE SERIALIZATION
      ===================================================================== */
  const DEFAULT_STATE = {
    title: "Happy New Year 2027",
    subtitle: "Wishing you joy, health, and endless possibilities.",
    signature: "— From Your Friends",
    font: "font-serif-elegant",
    glowColor: "#fbbf24",
    bgTop: "#050816",
    bgMid: "#0d1633",
    bgBottom: "#1a1026",
    fwPalette: "gold-white",
    frequency: 5,
    speed: 5,
    music: "auld",
    volume: 60,
    showStars: true,
    autoFw: true,
    showBanner: true
  };

  const THEME_PRESETS = {
    "midnight-gold": {
      glowColor: "#fbbf24", bgTop: "#050816", bgMid: "#0d1633", bgBottom: "#1a1026"
    },
    "deep-nebula": {
      glowColor: "#e879f9", bgTop: "#090418", bgMid: "#1e0d3d", bgBottom: "#0f172a"
    },
    "royal-emerald": {
      glowColor: "#34d399", bgTop: "#03120e", bgMid: "#062b22", bgBottom: "#0b1929"
    },
    "rose-dusk": {
      glowColor: "#fb7185", bgTop: "#1a0610", bgMid: "#361224", bgBottom: "#121024"
    }
  };

  const FW_PALETTES = {
    "gold-white":  ["#fde68a", "#fbbf24", "#f59e0b", "#ffffff", "#fffbeb"],
    "rainbow":     ["#ff4d6d", "#ffbe0b", "#3a86ff", "#06d6a0", "#8338ec", "#ff006e"],
    "neon-cyber":  ["#00f5d4", "#00bbf9", "#f15bb5", "#fee440", "#9b5de5"],
    "warm-sunset": ["#ff595e", "#ff924c", "#ffca3a", "#f72585", "#ffd6a5"]
  };

  // Safe UTF-8 Base64 helpers for shareable URL hashes
  function encodeStateToHash(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeStateFromHash(str) {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  let isViewerMode = false;
  let state = { ...DEFAULT_STATE };

  // Load from URL hash if present
  (function loadInitialState() {
    try {
      const hash = window.location.hash;
      if (hash && hash.startsWith("#data=")) {
        const encoded = hash.slice(6);
        const decoded = decodeStateFromHash(encoded);
        state = { ...DEFAULT_STATE, ...decoded };
        isViewerMode = true;
      }
    } catch (e) {
      console.warn("Could not parse share hash, using defaults.", e);
    }
  })();

  /* =====================================================================
      2. DOM REFERENCES & LIVE UI BINDING
      ===================================================================== */
  const elSky = document.getElementById("sky-bg");
  const elTitle = document.getElementById("hero-title");
  const elSubtitle = document.getElementById("hero-subtitle");
  const elSignature = document.getElementById("hero-signature");
  const elBanner = document.getElementById("countdown-banner");
  const elCountdownText = document.getElementById("countdown-text");
  const elHint = document.getElementById("interaction-hint");
  const elDrawer = document.getElementById("customizer-drawer");
  const elToast = document.getElementById("toast");

  const inputs = {
    title: document.getElementById("input-title"),
    subtitle: document.getElementById("input-subtitle"),
    signature: document.getElementById("input-signature"),
    font: document.getElementById("select-font"),
    glowColor: document.getElementById("color-glow"),
    bgTop: document.getElementById("color-bg-top"),
    bgMid: document.getElementById("color-bg-mid"),
    bgBottom: document.getElementById("color-bg-bottom"),
    fwPalette: document.getElementById("select-fw-palette"),
    frequency: document.getElementById("range-frequency"),
    speed: document.getElementById("range-speed"),
    music: document.getElementById("select-music"),
    volume: document.getElementById("range-volume"),
    showStars: document.getElementById("toggle-stars"),
    autoFw: document.getElementById("toggle-autofw"),
    showBanner: document.getElementById("toggle-banner")
  };

  const labels = {
    frequency: document.getElementById("val-frequency"),
    speed: document.getElementById("val-speed"),
    volume: document.getElementById("val-volume")
  };

  function applyStateToUI() {
    // Greeting text
    elTitle.textContent = state.title || "Happy New Year 2027";
    elSubtitle.textContent = state.subtitle;
    elSignature.textContent = state.signature;

    // Font class
    elTitle.classList.remove("font-serif-elegant", "font-sans-modern", "font-script-festive", "font-display-bold");
    elTitle.classList.add(state.font || "font-serif-elegant");

    // CSS custom properties for sky and glow
    document.documentElement.style.setProperty("--glow-color", state.glowColor);
    document.documentElement.style.setProperty("--bg-top", state.bgTop);
    document.documentElement.style.setProperty("--bg-mid", state.bgMid);
    document.documentElement.style.setProperty("--bg-bottom", state.bgBottom);

    // Banner visibility
    elBanner.style.display = state.showBanner ? "inline-flex" : "none";

    // Sync drawer form inputs
    inputs.title.value = state.title;
    inputs.subtitle.value = state.subtitle;
    inputs.signature.value = state.signature;
    inputs.font.value = state.font;
    inputs.glowColor.value = state.glowColor;
    inputs.bgTop.value = state.bgTop;
    inputs.bgMid.value = state.bgMid;
    inputs.bgBottom.value = state.bgBottom;
    inputs.fwPalette.value = state.fwPalette;
    inputs.frequency.value = state.frequency;
    inputs.speed.value = state.speed;
    inputs.music.value = state.music;
    inputs.volume.value = state.volume;
    inputs.showStars.checked = state.showStars;
    inputs.autoFw.checked = state.autoFw;
    inputs.showBanner.checked = state.showBanner;

    labels.frequency.textContent = state.frequency;
    labels.speed.textContent = state.speed;
    labels.volume.textContent = `${state.volume}%`;

    if (musicEngine && musicEngine.masterGain) {
      musicEngine.setVolume(state.volume / 100);
    }
  }

  // Live countdown to Jan 1, 2027 00:00:00 local time
  function updateCountdown() {
    const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
    const now = Date.now();
    const diff = target - now;
    if (diff <= 0) {
      elCountdownText.textContent = "Happy New Year 2027!";
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, "0");
    elCountdownText.textContent = d > 0
      ? `Countdown: ${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`
      : `Countdown: ${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // Toast notification helper
  let toastTimer = null;
  function showToast(message) {
    elToast.textContent = message;
    elToast.classList.remove("hidden-toast");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add("hidden-toast"), 2800);
  }

  // Copy shareable link using safe fallback for iframes
  function getShareableUrl() {
    const hash = "#data=" + encodeStateToHash(state);
    const url = window.location.origin + window.location.pathname + hash;
    history.replaceState(null, "", hash);
    return url;
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    document.execCommand("copy");
    document.body.removeChild(temp);
  }

  function copyShareableLink() {
    try {
      const url = getShareableUrl();
      copyTextSafe(url);
      const preview = document.getElementById("short-url-preview");
      preview.textContent = url;
      preview.classList.remove("hidden");
      showToast("Shareable link copied!");
    } catch (err) {
      console.error("Copy failed:", err);
      showToast("Link updated in address bar!");
    }
  }

  async function shortenAndCopyShareableLink() {
    const shortenBtn = document.getElementById("shorten-link-btn");
    const preview = document.getElementById("short-url-preview");
    const fullUrl = getShareableUrl();

    shortenBtn.disabled = true;
    shortenBtn.textContent = "Shortening...";

    try {
      const endpoint = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(fullUrl)}`;
      const res = await fetch(endpoint, { method: "GET" });
      if (!res.ok) throw new Error("Shortener HTTP error");
      const shortUrl = (await res.text()).trim();
      if (!shortUrl.startsWith("http")) throw new Error("Invalid shortened URL");

      copyTextSafe(shortUrl);
      preview.textContent = shortUrl;
      preview.classList.remove("hidden");
      showToast("Shortened link copied!");
    } catch (err) {
      console.warn("URL shortener fallback:", err);
      copyTextSafe(fullUrl);
      preview.textContent = fullUrl;
      preview.classList.remove("hidden");
      showToast("Shortener unavailable — full link copied!");
    } finally {
      shortenBtn.disabled = false;
      shortenBtn.textContent = "Shorten URL";
    }
  }

  /* =====================================================================
      3. WEB AUDIO API SYNTHESIZED CELEBRATION MUSIC ENGINE
      ===================================================================== */
  const MELODIES = {
    auld: {
      tempo: 420,
      wave: "triangle",
      notes: [
        [261.63,1],[349.23,1.5],[349.23,0.5],[349.23,1],[440.00,1],
        [392.00,1.5],[349.23,0.5],[392.00,1],[440.00,1],
        [349.23,1.5],[349.23,0.5],[440.00,1],[523.25,1],[587.33,2.5],
        [587.33,1],[523.25,1.5],[440.00,0.5],[440.00,1],[349.23,1],
        [392.00,1.5],[349.23,0.5],[392.00,1],[440.00,1],
        [349.23,1.5],[293.66,0.5],[293.66,1],[261.63,1],[349.23,2.5]
      ]
    },
    chimes: {
      tempo: 340,
      wave: "sine",
      notes: [
        [523.25,1],[659.25,1],[783.99,1],[1046.5,2],
        [987.77,1],[783.99,1],[659.25,1],[523.25,2],
        [587.33,1],[698.46,1],[880.00,1],[1046.5,2],
        [987.77,1],[880.00,1],[783.99,2],[0,1]
      ]
    },
    synth: {
      tempo: 220,
      wave: "sawtooth",
      notes: [
        [261.63,1],[329.63,1],[392.00,1],[523.25,1],[392.00,1],[329.63,1],
        [293.66,1],[349.23,1],[440.00,1],[587.33,1],[440.00,1],[349.23,1],
        [329.63,1],[392.00,1],[493.88,1],[659.25,1],[587.33,1],[493.88,1],
        [523.25,2],[392.00,2],[261.63,2]
      ]
    },
    bells: {
      tempo: 520,
      wave: "sine",
      notes: [
        [783.99,1],[659.25,1],[523.25,2],[659.25,1],[783.99,1],[1046.5,2],
        [880.00,1],[783.99,1],[659.25,2],[587.33,1],[659.25,1],[523.25,3]
      ]
    }
  };

  const musicEngine = {
    ctx: null,
    masterGain: null,
    isPlaying: false,
    timer: null,
    noteIdx: 0,

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = (state.volume / 100) * 0.25;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },

    setVolume(norm) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(norm * 0.25, this.ctx.currentTime, 0.05);
      }
    },

    playNote(freq, durSec, waveType) {
      if (!freq || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(waveType === "sawtooth" ? 1600 : 3200, now);

      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.45, now + 0.03);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 1.15);

      osc.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + durSec * 1.2);
    },

    scheduleNext() {
      if (!this.isPlaying) return;
      const track = MELODIES[state.music] || MELODIES.auld;
      const [freq, beats] = track.notes[this.noteIdx % track.notes.length];
      const durMs = beats * track.tempo;
      this.playNote(freq, durMs / 1000, track.wave);
      this.noteIdx++;
      this.timer = setTimeout(() => this.scheduleNext(), durMs);
    },

    start() {
      this.init();
      if (this.isPlaying) return;
      this.isPlaying = true;
      updateMusicButtonUI();
      this.scheduleNext();
    },

    stop() {
      this.isPlaying = false;
      clearTimeout(this.timer);
      updateMusicButtonUI();
    },

    toggle() {
      if (this.isPlaying) this.stop();
      else this.start();
    },

    restartTrack() {
      this.noteIdx = 0;
      if (this.isPlaying) {
        clearTimeout(this.timer);
        this.scheduleNext();
      }
    }
  };

  const elMusicLabel = document.getElementById("music-label");
  const elIconOff = document.getElementById("icon-sound-off");
  const elIconOn = document.getElementById("icon-sound-on");

  function updateMusicButtonUI() {
    if (musicEngine.isPlaying) {
      elIconOff.classList.add("hidden");
      elIconOn.classList.remove("hidden");
      elMusicLabel.textContent = "Mute Music";
    } else {
      elIconOff.classList.remove("hidden");
      elIconOn.classList.add("hidden");
      elMusicLabel.textContent = "Play Music";
    }
  }

  /* =====================================================================
      4. INTERACTIVE HTML5 CANVAS: STARS & REALISTIC FIREWORKS
      ===================================================================== */
  const canvas = document.getElementById("fw-canvas");
  const ctx = canvas.getContext("2d");

  let cw = 0;
  let ch = 0;
  let stars = [];
  let rockets = [];
  let particles = [];
  let lastAutoLaunch = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    generateStars();
  }

  function generateStars() {
    stars = [];
    const count = Math.floor((cw * ch) / 9000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * cw,
        y: Math.random() * ch * 0.85,
        r: Math.random() * 1.6 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.025 + 0.008
      });
    }
  }

  function randomColor() {
    const list = FW_PALETTES[state.fwPalette] || FW_PALETTES["gold-white"];
    return list[Math.floor(Math.random() * list.length)];
  }

  function launchRocket(targetX, targetY) {
    const startX = targetX !== undefined ? targetX : Math.random() * cw * 0.8 + cw * 0.1;
    const destY = targetY !== undefined ? targetY : Math.random() * ch * 0.42 + ch * 0.1;
    const speedFactor = 0.65 + (state.speed / 10) * 1.15;
    const vy = -(Math.random() * 3.5 + 8.5) * speedFactor;

    rockets.push({
      x: startX,
      y: ch + 10,
      vx: (Math.random() - 0.5) * 1.4,
      vy,
      targetY: destY,
      color: randomColor(),
      trail: []
    });
  }

  function explode(x, y, baseColor) {
    const count = Math.floor(Math.random() * 35 + 55);
    const isMulti = state.fwPalette === "rainbow" || state.fwPalette === "neon-cyber";
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const speed = Math.random() * 5.2 + 1.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: Math.random() * 0.014 + 0.01,
        size: Math.random() * 2.4 + 1.1,
        color: isMulti ? randomColor() : baseColor,
        gravity: 0.065,
        drag: 0.965
      });
    }
  }

  function animate(timestamp) {
    requestAnimationFrame(animate);

    // Clear with slight transparency so fireworks leave luminous trails
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(0, 0, cw, ch);

    ctx.globalCompositeOperation = "lighter";

    // Draw twinkling stars
    if (state.showStars) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.phase += s.speed;
        const alpha = 0.25 + 0.65 * Math.abs(Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Auto-launch rockets based on frequency slider
    if (state.autoFw) {
      const intervalMs = Math.max(280, 1950 - state.frequency * 165);
      if (timestamp - lastAutoLaunch > intervalMs) {
        launchRocket();
        if (state.frequency >= 8 && Math.random() < 0.45) launchRocket();
        lastAutoLaunch = timestamp;
      }
    }

    // Update & draw rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 7) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy *= 0.985;

      // Draw rocket trail
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (r.trail.length > 0) {
        ctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let t = 1; t < r.trail.length; t++) ctx.lineTo(r.trail[t].x, r.trail[t].y);
      }
      ctx.stroke();

      // Explode when reaching target altitude or slowing down
      if (r.y <= r.targetY || r.vy >= -0.8) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    // Update & draw sparks
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  /* =====================================================================
      5. EVENT LISTENERS
      ===================================================================== */
  window.addEventListener("resize", resizeCanvas);

  // Click/tap anywhere on canvas to launch firework & unlock audio
  let hasInteracted = false;
  function handleCanvasInteract(clientX, clientY) {
    launchRocket(clientX, clientY);
    if (!hasInteracted) {
      hasInteracted = true;
      elHint.style.opacity = "0";
      musicEngine.start();
    }
  }

  canvas.addEventListener("click", (e) => {
    handleCanvasInteract(e.clientX, e.clientY);
  });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches.length > 0) {
      handleCanvasInteract(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  // Top bar controls
  document.getElementById("music-toggle").addEventListener("click", () => {
    hasInteracted = true;
    elHint.style.opacity = "0";
    musicEngine.toggle();
  });

  document.getElementById("quick-share-btn").addEventListener("click", copyShareableLink);
  document.getElementById("copy-link-btn").addEventListener("click", copyShareableLink);
  document.getElementById("shorten-link-btn").addEventListener("click", shortenAndCopyShareableLink);

  // Drawer open/close
  document.getElementById("drawer-toggle").addEventListener("click", () => {
    elDrawer.classList.toggle("closed");
  });
  document.getElementById("drawer-close").addEventListener("click", () => {
    elDrawer.classList.add("closed");
  });

  // Reset to default
  document.getElementById("reset-btn").addEventListener("click", () => {
    state = { ...DEFAULT_STATE };
    applyStateToUI();
    history.replaceState(null, "", window.location.pathname);
    showToast("Reset to defaults!");
  });

  // Bind text/select/color/range/checkbox inputs
  inputs.title.addEventListener("input", (e) => { state.title = e.target.value; applyStateToUI(); });
  inputs.subtitle.addEventListener("input", (e) => { state.subtitle = e.target.value; applyStateToUI(); });
  inputs.signature.addEventListener("input", (e) => { state.signature = e.target.value; applyStateToUI(); });
  inputs.font.addEventListener("change", (e) => { state.font = e.target.value; applyStateToUI(); });

  inputs.glowColor.addEventListener("input", (e) => { state.glowColor = e.target.value; applyStateToUI(); });
  inputs.bgTop.addEventListener("input", (e) => { state.bgTop = e.target.value; applyStateToUI(); });
  inputs.bgMid.addEventListener("input", (e) => { state.bgMid = e.target.value; applyStateToUI(); });
  inputs.bgBottom.addEventListener("input", (e) => { state.bgBottom = e.target.value; applyStateToUI(); });

  inputs.fwPalette.addEventListener("change", (e) => { state.fwPalette = e.target.value; launchRocket(); });
  inputs.frequency.addEventListener("input", (e) => { state.frequency = Number(e.target.value); applyStateToUI(); });
  inputs.speed.addEventListener("input", (e) => { state.speed = Number(e.target.value); applyStateToUI(); });

  inputs.music.addEventListener("change", (e) => {
    state.music = e.target.value;
    musicEngine.restartTrack();
    if (!musicEngine.isPlaying) musicEngine.start();
  });
  inputs.volume.addEventListener("input", (e) => { state.volume = Number(e.target.value); applyStateToUI(); });

  inputs.showStars.addEventListener("change", (e) => { state.showStars = e.target.checked; });
  inputs.autoFw.addEventListener("change", (e) => { state.autoFw = e.target.checked; });
  inputs.showBanner.addEventListener("change", (e) => { state.showBanner = e.target.checked; applyStateToUI(); });

  // Theme preset buttons
  document.querySelectorAll(".theme-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-theme");
      const preset = THEME_PRESETS[key];
      if (preset) {
        Object.assign(state, preset);
        applyStateToUI();
      }
    });
  });

  // Boot on window load
  window.onload = function () {
    applyStateToUI();
    resizeCanvas();
    // Start with a celebratory burst
    setTimeout(() => launchRocket(cw * 0.3, ch * 0.28), 250);
    setTimeout(() => launchRocket(cw * 0.7, ch * 0.24), 550);
    requestAnimationFrame(animate);
  };