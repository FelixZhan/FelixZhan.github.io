// Felix Zhan: the homepage. The dancer in box 4, the Honors and Experience
// panels, copying the address, and the envelopes in Contact. Hover previews
// for links live in link-previews.js.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- the opening: the portrait first, then the cards ----------
  // First visit of a session only (the head script decides). A thin bar
  // fills along the top while the portrait waits in the middle of the
  // screen; the portrait shrinks a little, then flies into its card, and
  // the cards come out from behind it, each from the portrait's side.
  // Then the headings rise into place and the page can scroll.
  const root = document.documentElement;
  const opening = () => {
    if (!root.classList.contains("intro")) return;
    try { sessionStorage.setItem("fz-intro", "1"); } catch (e) {}
    const cell = document.querySelector("[data-intro-photo]");
    const real = cell && cell.querySelector("img");
    const end = () => root.classList.remove("intro");
    if (!real) return end();
    window.scrollTo(0, 0);
    const out2 = "cubic-bezier(.215,.61,.355,1)"; // power2.out
    const out3 = "cubic-bezier(.165,.84,.44,1)"; // power3.out
    const sine = "cubic-bezier(.39,.575,.565,1)"; // sine.out
    const bar = document.createElement("div");
    bar.className = "intro-bar";
    const pic = document.createElement("img");
    pic.className = "intro-photo";
    pic.alt = "";
    pic.src = real.currentSrc || real.src;
    let box, w, h, left, top;
    const place = () => {
      box = cell.getBoundingClientRect();
      const aspect = box.width / box.height;
      w = Math.min(innerWidth * 0.3, innerHeight * 0.6 * aspect);
      h = w / aspect;
      left = (innerWidth - w) / 2;
      top = (innerHeight - h) / 2;
      Object.assign(pic.style, { left: left + "px", top: top + "px", width: w + "px", height: h + "px", borderRadius: (16 * w) / box.width + "px" });
    };
    const anims = [];
    const run = (el, frames, opts) => {
      const a = el.animate(frames, Object.assign({ fill: "both" }, opts));
      anims.push(a);
      return a;
    };
    // the timeline, in ms; the portrait waits alone for T.wait
    const T = { wait: 800, shrink: 400, fly: 400, cards: 400 };
    const flyAt = T.wait + T.shrink + 200; // 1400
    const cardsAt = flyAt + 100; // 1500, as the portrait comes in
    const landAt = flyAt + T.fly; // 1800
    const go = () => {
      place();
      if (box.bottom > innerHeight || box.width < 40) return end(); // portrait not on the first screen
      document.body.append(bar, pic);
      run(bar, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: T.wait, easing: "linear" });
      run(bar, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: landAt });
      run(pic, [{ transform: "scale(1)" }, { transform: "scale(.8)" }], { duration: T.shrink, delay: T.wait, easing: sine });
      setTimeout(() => {
        // where the card is now, in case anything moved since
        const b = cell.getBoundingClientRect();
        const s = b.width / w;
        const dx = b.left + b.width / 2 - (left + w / 2);
        const dy = b.top + b.height / 2 - (top + h / 2);
        const fly = run(pic, [{ transform: "scale(.8)" }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }], { duration: T.fly, easing: out2 });
        // swap in the real portrait the moment the flight lands, then
        // tidy up once every last move has finished
        fly.finished.then(() => {
          cell.style.opacity = "1";
          pic.remove();
          return Promise.all(anims.map((a) => a.finished));
        }).then(() => {
          end();
          cell.style.opacity = "";
          anims.forEach((a) => a.cancel());
          bar.remove();
        }).catch(end);
      }, flyAt);
      const from = { down: "0,100%", up: "0,-100%", left: "-100%,0", right: "100%,0" };
      document.querySelectorAll("[data-intro]").forEach((card) => {
        run(card, [
          { transform: "translate(" + from[card.dataset.intro] + ") scale(0)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ], { duration: T.cards, delay: cardsAt, easing: out2 });
        card.querySelectorAll("h1, h2").forEach((head) =>
          run(head, [{ transform: "translateY(30px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 800, delay: landAt, easing: out3 })
        );
      });
      // what lies below the first screen comes in with the cards
      document.querySelectorAll(".page > :not(#top)").forEach((part) =>
        run(part, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: cardsAt, easing: out2 })
      );
    };
    // start once the portrait can be drawn, so it never flies in blank
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([fonts, pic.decode ? pic.decode().catch(() => {}) : null]).then(() => {
      if (!root.classList.contains("intro")) return;
      go();
    });
  };
  opening();

  // ---------- the dancer: one new pose each time the pointer arrives ----------
  // Poses from dancer.js, legs already shortened a twentieth. Once a move
  // starts it always finishes; a second visit during it is ignored.
  const POSES = [[[28.3, 31.15], [33, 47.75], [41, 49.75], [25, 45.75], [56, 45.75], [12, 35.75], [71, 41.75], [3, 24.75], [49, 83.75], [38, 84.75], [69.9, 74.25], [38.95, 110.4], [90.8, 62.85], [39.9, 137.0]], [[51, 27.6], [51, 43.3], [60, 43.8], [42, 42.8], [66, 25.8], [31, 55.8], [54, 11.8], [40, 70.8], [57, 82.8], [45, 82.8], [57.95, 109.4], [30.75, 99.9], [57.95, 136.0], [54.5, 107.5]], [[50, 26.6], [50, 42.8], [59, 42.8], [41, 42.8], [65, 25.8], [35, 25.8], [54, 11.8], [46, 11.8], [56, 82.8], [44, 82.8], [54.1, 109.4], [45.9, 109.4], [52.2, 136.0], [47.8, 136.0]], [[50, 26.6], [50, 42.8], [59, 42.8], [41, 42.8], [64, 60.8], [36, 60.8], [56, 74.8], [44, 74.8], [56, 82.8], [44, 82.8], [56.95, 109.4], [43.05, 109.4], [55.05, 136.0], [44.95, 136.0]], [[50, 26.6], [50, 42.8], [59, 42.8], [41, 42.8], [74, 45.8], [26, 45.8], [89, 43.8], [11, 43.8], [56, 82.8], [44, 82.8], [61.7, 109.4], [38.3, 109.4], [66.45, 136.0], [33.55, 136.0]]];
  // Their names, as dancer.js gives them; shown under the figure.
  const NAMES = ["Arabesque", "Passé", "Fifth position, arms up", "First position", "Second position, arms open"];
  const EDGES = [[12, 10], [10, 8], [13, 11], [11, 9], [8, 9], [2, 8], [3, 9], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [0, 1]];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const poser = document.querySelector(".poser");
  if (poser) {
    const svg = poser.querySelector("svg");
    const lines = svg.querySelectorAll("line");
    const joints = svg.querySelectorAll(".joint");
    const head = svg.querySelector(".head");
    const caption = document.querySelector(".pose-name");
    let index = 0;
    let pts = POSES[0].map((p) => p.slice());
    let busy = false;
    const render = (p) => {
      EDGES.forEach(([a, b], i) => {
        lines[i].setAttribute("x1", p[a][0].toFixed(2));
        lines[i].setAttribute("y1", p[a][1].toFixed(2));
        lines[i].setAttribute("x2", p[b][0].toFixed(2));
        lines[i].setAttribute("y2", p[b][1].toFixed(2));
      });
      joints.forEach((dot, i) => {
        dot.setAttribute("cx", p[i][0].toFixed(2));
        dot.setAttribute("cy", p[i][1].toFixed(2));
      });
      head.setAttribute("cx", p[0][0].toFixed(2));
      head.setAttribute("cy", p[0][1].toFixed(2));
    };
    const step = () => {
      if (busy) return;
      index = (index + 1) % POSES.length;
      const target = POSES[index];
      if (caption) caption.textContent = NAMES[index];
      if (reduce.matches) {
        pts = target.map((p) => p.slice());
        render(pts);
        return;
      }
      busy = true;
      const from = pts.map((p) => p.slice());
      const t0 = performance.now();
      const ms = 460;
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        const e = ease(t);
        pts = from.map((p, n) => [p[0] + (target[n][0] - p[0]) * e, p[1] + (target[n][1] - p[1]) * e]);
        render(pts);
        if (t < 1) requestAnimationFrame(frame);
        else busy = false;
      };
      requestAnimationFrame(frame);
    };
    poser.addEventListener("pointerenter", step);
    poser.addEventListener("focus", step);
    poser.addEventListener("click", step);
  }

  // ---------- Honors and Experience: each row opens its details ----------
  // As on the current site (a <dialog> filled from a <template>), with a short
  // fade on the way out. Escape, the close button and a click on the dimmed
  // page around the panel all close it; focus goes back to the row.
  const dialog = document.querySelector(".detail");
  if (dialog) {
    const dTitle = dialog.querySelector(".detail-title");
    const dBody = dialog.querySelector(".detail-body");
    let opener = null;
    let closing = false;
    const shut = () => {
      if (!dialog.open || closing) return;
      if (reduce.matches) {
        dialog.close();
        return;
      }
      closing = true;
      dialog.classList.add("is-closing");
      setTimeout(() => {
        dialog.classList.remove("is-closing");
        closing = false;
        dialog.close();
      }, 180);
    };
    document.querySelectorAll("[data-detail]").forEach((row) => {
      row.addEventListener("click", () => {
        const tpl = document.getElementById(row.dataset.detail);
        if (!tpl) return;
        opener = row;
        dTitle.textContent = tpl.dataset.title;
        dBody.replaceChildren(tpl.content.cloneNode(true));
        dialog.showModal();
      });
    });
    dialog.querySelector(".detail-close").addEventListener("click", shut);
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) shut();
    });
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      shut();
    });
    dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  }

  // ---------- Contact: copy the address ----------
  const copyControl = document.querySelector(".copy-control");
  if (copyControl) {
    let timer = 0;
    copyControl.querySelector(".copy").addEventListener("click", () => {
      try {
        navigator.clipboard?.writeText("fzhan@mit.edu");
      } catch (e) {}
      const done = copyControl.querySelector(".copy-done");
      done.classList.remove("is-copied");
      void done.offsetWidth;
      done.classList.add("is-copied");
      clearTimeout(timer);
      timer = setTimeout(() => done.classList.remove("is-copied"), 1100);
    });
  }

  // ---------- Contact: a stream of envelopes off the cursor ----------
  // Flat sage envelopes, drawn here: mail leaving a busy desk. One is let
  // go for every 18px the cursor travels, placed along its path, so moving
  // the mouse sends a steady stream. Each starts small and grows as it
  // goes; it is tossed a little way (some of the cursor's speed, a small
  // kick of its own), then falls, fluttering from side to side, tilting
  // and turning over as paper does, and fades out within a second and a
  // half. The numbers are kept modest so it stays busy, not messy.
  const contact = document.getElementById("contact");
  const canvas = contact.querySelector(".mail-fx");
  const ctx = canvas.getContext("2d");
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
  size();
  window.addEventListener("resize", size);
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
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - then) / 1000));
    then = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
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
      n.a = Math.min(1, n.t / 0.05) * (p < 0.34 ? 1 : (1 - (p - 0.34) / 0.66) ** 1.5);
      // small at first, about two and a half times that by the end
      n.s = n.s0 * (0.42 + 0.63 * (1 - (1 - p) ** 2));
      envelope(n);
    }
    while (notes.length && notes[0].t >= LIFE) notes.shift();
    raf = notes.length ? requestAnimationFrame(tick) : 0;
  };
  // (vx, vy): the cursor's speed, px/s
  const spawn = (x, y, vx, vy) => {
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
    if (last) {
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
