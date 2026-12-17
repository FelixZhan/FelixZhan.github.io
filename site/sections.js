// Felix Zhan: the sections after the first screen. Two things move here:
// the Honors and Experience lists (one card in focus at a time), the detail panel and
// the envelopes that leave the cursor in Contact.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wide = window.matchMedia("(min-width: 901px)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- Honors and Experience: each card opens its details ----------
  const dialog = document.querySelector(".detail");
  const dTitle = dialog.querySelector(".detail-title");
  const dBody = dialog.querySelector(".detail-body");
  let opener = null;
  document.querySelectorAll(".card[data-detail]").forEach((card) => {
    card.addEventListener("click", () => {
      const tpl = document.getElementById(card.dataset.detail);
      opener = card;
      dTitle.textContent = tpl.dataset.title;
      dBody.replaceChildren(tpl.content.cloneNode(true));
      dialog.showModal();
    });
  });
  dialog.querySelector(".detail-close").addEventListener("click", () => dialog.close());
  // a click on the dimmed page around the panel closes it too
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));

  // ---------- Honors and Experience: one card in focus ----------
  // Wide screens: the card in focus is in full ink with a soft highlight
  // gliding behind it; the others are dimmed. Hovering or tabbing to a card
  // focuses it. The wheel is left to the page: scrolling over the list
  // scrolls the page, as anywhere else.
  const live = () => wide.matches;
  document.querySelectorAll(".stage").forEach((stage) => {
    const items = [...stage.children];
    const glow = document.createElement("li");
    glow.className = "stage-glow";
    glow.setAttribute("aria-hidden", "true");
    stage.prepend(glow);
    let focusIdx = 0;
    const placeGlow = () => {
      const card = items[focusIdx].querySelector(".card");
      glow.style.transform = `translateY(${card.offsetTop}px)`; // the card is placed against the list
      glow.style.height = `${card.offsetHeight}px`;
    };
    const focusRole = (i) => {
      focusIdx = clamp(i, 0, items.length - 1);
      items.forEach((li, n) => li.classList.toggle("is-focus", n === focusIdx));
      if (live()) placeGlow();
    };
    const sync = () => {
      stage.classList.toggle("is-live", live());
      glow.hidden = !live();
      if (live()) placeGlow();
    };
    items.forEach((li, i) => {
      li.querySelector(".card").addEventListener("focus", () => live() && focusRole(i));
      li.addEventListener("pointerenter", (e) => live() && e.pointerType === "mouse" && focusRole(i));
    });
    wide.addEventListener("change", sync);
    if (window.ResizeObserver) new ResizeObserver(() => live() && placeGlow()).observe(stage);
    focusRole(0);
    sync();
  });

  // ---------- Contact: copy the address ----------
  // "Copied!" shows under the icon for a second, then fades.
  const copyBtn = document.querySelector(".copy");
  const copyControl = copyBtn.parentElement;
  const copyDone = copyControl.querySelector(".copy-done");
  copyBtn.addEventListener("click", async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText("fzhan@mit.edu");
    } catch {
      ok = false;
      // without clipboard access, select the address so it can be copied
      const range = document.createRange();
      range.selectNodeContents(document.querySelector(".contact-email"));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    copyDone.textContent = ok ? "Copied!" : "Selected";
    copyControl.classList.remove("is-copied");
    void copyControl.offsetWidth; // restart the fade on a second click
    copyControl.classList.add("is-copied");
    clearTimeout(copyBtn._t);
    copyBtn._t = setTimeout(() => copyControl.classList.remove("is-copied"), 1000);
  });

  // ---------- Contact: the address under the word "email" ----------
  // The address is centred under the underlined word, not the page.
  const mailLink = document.querySelector(".contact-call a");
  const address = document.querySelector(".contact-address");
  const mailText = document.querySelector(".contact-email");
  const centreAddress = () => {
    if (!mailLink || !address || !mailText) return;
    address.style.setProperty("--addr-shift", "0px");
    const rects = mailLink.getClientRects();
    if (rects.length !== 1) return; // the word broke across lines: keep it centred
    const link = rects[0];
    const text = mailText.getBoundingClientRect();
    const shift = link.left + link.width / 2 - (text.left + text.width / 2);
    address.style.setProperty("--addr-shift", `${shift.toFixed(1)}px`);
  };
  centreAddress();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(centreAddress);
  window.addEventListener("resize", centreAddress);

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
