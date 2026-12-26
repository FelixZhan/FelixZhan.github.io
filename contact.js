(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- Contact: copy the address ----------
  const copyButton = document.querySelector(".copy");
  if (copyButton) {
    const address = document.querySelector("#contact-title .call").pathname;
    const email = document.querySelector(".contact-email");
    const label = email.textContent;
    const status = document.querySelector(".copy-done");
    let timer, lastAttempt = 0;

    function copySelection() {
      // Leave the real address selectable if the browser blocks both methods.
      email.textContent = address;
      try {
        window.getSelection().selectAllChildren(email);
        return document.execCommand("copy");
      } catch {
        return false;
      }
    }

    copyButton.addEventListener("click", async () => {
      const attempt = ++lastAttempt;
      clearTimeout(timer);
      status.classList.remove("is-copied");
      status.textContent = "";
      try {
        await navigator.clipboard.writeText(address);
      } catch {
        if (attempt !== lastAttempt) return;
        if (!copySelection()) {
          status.textContent = "Couldn’t copy. Please copy the address manually.";
          return;
        }
      }
      if (attempt !== lastAttempt) return;
      if (email.textContent !== label) email.textContent = label;
      status.textContent = "Copied!";
      status.classList.add("is-copied");
      timer = setTimeout(() => {
        status.classList.remove("is-copied");
        status.textContent = "";
      }, 1600);
      window.fzTrack?.("email_copy");
    });
  }

  // Keep the dark part of the gradient behind wrapped text and copy feedback.
  const contact = document.getElementById("contact");
  if ("ResizeObserver" in window) {
    const content = contact.querySelector(".contact-body");
    new ResizeObserver(() => {
      contact.style.setProperty("--contact-half", (content.offsetHeight / 2) + "px");
    }).observe(content);
  }

  // ---------- Contact: a stream of envelopes off the cursor ----------
  // Flat sage envelopes, drawn here: mail leaving a busy desk. One is let
  // go for every 18px the cursor travels, placed along its path, so moving
  // the mouse sends a steady stream. Each starts small and grows as it
  // goes; it is tossed a little way (some of the cursor's speed, a small
  // kick of its own), then falls, fluttering from side to side, tilting
  // and turning over as paper does, and fades out within a second and a
  // half. The numbers are kept modest so it stays busy, not messy.
  const canvas = contact.querySelector(".mail-fx");
  let ctx;
  const notes = [];
  const STEP = 18; // px of cursor travel per envelope
  const LIFE = 1.5; // seconds
  const GRAVITY = 320; // px/s²
  const MAX = 240;
  let raf = 0;
  let dpr = 1;
  let then = 0;
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(contact.clientWidth * dpr);
    canvas.height = Math.round(contact.clientHeight * dpr);
  };
  const prepare = () => {
    if (ctx) return true;
    ctx = canvas.getContext("2d");
    if (!ctx) return false;
    size();
    window.addEventListener("resize", size);
    return true;
  };
  const envelope = (n) => {
    const w = 40 * n.s;
    const h = 27 * n.s;
    ctx.save();
    const face = Math.cos(n.flip); // turning over: the back shows when < 0
    ctx.translate(n.x, n.y);
    ctx.rotate(n.r);
    ctx.scale(Math.max(0.18, Math.abs(face)), 1);
    ctx.globalAlpha = n.a;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3 * n.s);
    ctx.fillStyle = face >= 0 ? "#a9d18e" : "#8fbf74";
    ctx.fill();
    if (face >= 0) {
      ctx.strokeStyle = "#5b8c57";
      ctx.lineWidth = 1.4 * n.s;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 2 * n.s, -h / 2 + 2 * n.s);
      ctx.lineTo(0, h * 0.08);
      ctx.lineTo(w / 2 - 2 * n.s, -h / 2 + 2 * n.s);
      ctx.stroke();
    }
    ctx.restore();
  };
  // Only invalidate the area occupied by the previous frame. The largest
  // rotated envelope fits inside a 32px radius, including antialiasing.
  let leftEdge = 0, topEdge = 0, rightEdge = 0, bottomEdge = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - then) / 1000));
    then = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (rightEdge > leftEdge) {
      ctx.clearRect(leftEdge, topEdge, rightEdge - leftEdge, bottomEdge - topEdge);
    }
    const width = canvas.width / dpr, height = canvas.height / dpr;
    leftEdge = width;
    topEdge = height;
    rightEdge = bottomEdge = 0;
    const drag = Math.exp(-dt / 0.7); // the air slows its sideways travel
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      n.t += dt;
      const p = n.t / LIFE;
      if (p >= 1) continue;
      // the flutter: it swings from side to side as it falls, and tilts
      // with each swing
      const swing = Math.cos(n.ph + n.t * n.f);
      n.vx = n.vx * drag + swing * n.amp * dt;
      n.vy = Math.min(n.vy + GRAVITY * dt, 260); // paper: it soon stops gaining speed
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.r += (n.vr + swing * 1.8) * dt;
      n.flip += n.vf * dt;
      // in at once, whole for the first third, then an easing fade
      n.a = p < 0.34 ? 1 : (1 - (p - 0.34) / 0.66) ** 1.5;
      // small at first, about two and a half times that by the end
      n.s = n.s0 * (0.42 + 0.63 * (1 - (1 - p) ** 2));
      if (n.x < -32 || n.x > width + 32 || n.y < -32 || n.y > height + 32) continue;
      leftEdge = Math.min(leftEdge, Math.floor(n.x) - 32);
      topEdge = Math.min(topEdge, Math.floor(n.y) - 32);
      rightEdge = Math.max(rightEdge, Math.ceil(n.x) + 32);
      bottomEdge = Math.max(bottomEdge, Math.ceil(n.y) + 32);
      envelope(n);
    }
    while (notes.length && notes[0].t >= LIFE) notes.shift();
    raf = notes.length ? requestAnimationFrame(tick) : 0;
  };
  // (vx, vy): the cursor's speed, px/s
  const spawn = (x, y, vx, vy) => {
    if (!prepare()) return;
    if (notes.length >= MAX) notes.shift();
    notes.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      // a toss: some of the cursor's speed, and a kick of its own
      vx: clamp(vx * 0.14, -190, 190) + (Math.random() - 0.5) * 150,
      vy: clamp(vy * 0.14, -190, 190) - 50 - Math.random() * 90,
      r: (Math.random() - 0.5) * 0.7,
      vr: (Math.random() - 0.5) * 2.4, // a slow spin, either way
      flip: Math.random() * 0.6,
      vf: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 2.6), // it turns over once or twice
      ph: Math.random() * Math.PI * 2,
      f: 6 + Math.random() * 4, // flutters a second
      amp: 260 + Math.random() * 240, // how hard each swing pushes it, px/s²
      s0: 0.95 + Math.random() * 0.3, // full size: 38 to 50px wide
      s: 0.4,
      a: 0,
      t: 0,
    });
    if (!raf) {
      then = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  let last = null;
  let left = STEP; // travel still to go before the next envelope
  contact.addEventListener("pointermove", (e) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    const r = contact.getBoundingClientRect();
    const point = { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
    // Start each new gesture at the pointer, without tracing the gap after a pause.
    if (!last || point.t - last.t > 150) {
      spawn(point.x, point.y, 0, 0);
      left = STEP;
    } else {
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      const dist = Math.hypot(dx, dy);
      const ms = Math.max(8, point.t - last.t);
      const vx = (dx / ms) * 1000;
      const vy = (dy / ms) * 1000;
      // along the path, so a fast sweep leaves an even stream, not clumps
      for (; left <= dist; left += STEP) {
        const f = left / dist;
        spawn(last.x + dx * f, last.y + dy * f, vx, vy);
      }
      left -= dist;
    }
    last = point;
  });
  contact.addEventListener("pointerleave", () => {
    last = null;
    left = STEP;
  });
  // a tap leaves a few
  contact.addEventListener("pointerdown", (e) => {
    if (reduce.matches || e.pointerType === "mouse") return;
    const r = contact.getBoundingClientRect();
    for (let k = 0; k < 5; k++) {
      spawn(e.clientX - r.left + (Math.random() - 0.5) * 36, e.clientY - r.top + (Math.random() - 0.5) * 24, 0, -600);
    }
  });
})();

