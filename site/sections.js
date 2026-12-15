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
  // focuses it, and one wheel or trackpad gesture over the list moves the
  // focus one card (past the first or last, the page scrolls on).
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
    let quiet = 0;
    let locked = false;
    const armUnlock = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => (locked = false), 140);
    };
    stage.addEventListener(
      "wheel",
      (e) => {
        if (!live() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
        if (locked) {
          e.preventDefault();
          armUnlock();
          return;
        }
        if (e.deltaY === 0) return;
        const n = focusIdx + (e.deltaY > 0 ? 1 : -1);
        if (n < 0 || n >= items.length) return; // let the page scroll on
        e.preventDefault();
        focusRole(n);
        locked = true;
        armUnlock();
      },
      { passive: false },
    );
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

  // ---------- Contact: envelopes fly off the cursor ----------
  // Flat sage envelopes, drawn here: each leaves the cursor with a little of
  // its speed, drifts, turns over and fades.
  const contact = document.getElementById("contact");
  const canvas = contact.querySelector(".mail-fx");
  const ctx = canvas.getContext("2d");
  const notes = [];
  let raf = 0;
  let dpr = 1;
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
    const face = Math.cos(n.flip); // turning over: the back shows when < 0
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.r);
    ctx.scale(Math.max(0.08, Math.abs(face)), 1);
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
  const tick = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      n.life += 1;
      n.vx *= 0.97;
      n.vy = n.vy * 0.97 + 0.045; // a slow fall
      n.x += n.vx;
      n.y += n.vy;
      n.r += n.vr;
      n.flip += n.vf;
      n.a = n.life < 8 ? n.life / 8 : clamp(1 - (n.life - 40) / 60);
      if (n.a <= 0) notes.splice(i, 1);
      else envelope(n);
    }
    raf = notes.length ? requestAnimationFrame(tick) : 0;
  };
  const spawn = (x, y, vx, vy) => {
    if (notes.length > 48) notes.shift();
    notes.push({
      x,
      y,
      vx: vx * 0.35 + (Math.random() - 0.5) * 1.6,
      vy: vy * 0.35 - 0.6 - Math.random() * 1.2,
      r: (Math.random() - 0.5) * 0.8,
      vr: (Math.random() - 0.5) * 0.06,
      flip: 0,
      vf: 0.03 + Math.random() * 0.06,
      s: 0.8 + Math.random() * 0.45,
      a: 0,
      life: 0,
    });
    if (!raf) raf = requestAnimationFrame(tick);
  };
  let last = null;
  let travel = 0;
  contact.addEventListener("pointermove", (e) => {
    if (reduce.matches || e.pointerType !== "mouse") return;
    const r = contact.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (last) {
      const dx = x - last.x;
      const dy = y - last.y;
      travel += Math.hypot(dx, dy);
      // one envelope for every 46px the cursor travels
      if (travel > 46) {
        travel = 0;
        spawn(x, y, dx, dy);
      }
    }
    last = { x, y };
  });
  contact.addEventListener("pointerleave", () => (last = null));
  // a tap sends a few
  contact.addEventListener("pointerdown", (e) => {
    if (reduce.matches || e.pointerType === "mouse") return;
    const r = contact.getBoundingClientRect();
    for (let k = 0; k < 4; k++) spawn(e.clientX - r.left, e.clientY - r.top, (Math.random() - 0.5) * 8, -2);
  });
})();
