(() => {
  const contact = document.querySelector(".contact");
  const center = contact.querySelector(".contact-center");
  const emailLink = contact.querySelector("#contact-title a");
  const addressRow = contact.querySelector(".contact-address-row");
  const email = emailLink.getAttribute("href").slice("mailto:".length);
  const copy = contact.querySelector(".copy-address");
  const copyControl = copy.parentElement;
  const fallback = contact.querySelector(".copy-fallback");
  const status = contact.querySelector(".copy-status");
  const manualStatus = contact.querySelector(".copy-manual-status");
  let statusTimer = 0;

  const alignAddress = () => {
    const label = emailLink.getBoundingClientRect();
    const area = center.getBoundingClientRect();
    const offset = label.left + label.width / 2 - (area.left + area.width / 2);
    addressRow.style.setProperty("--email-offset", `${offset}px`);
  };
  const addressLayout = new ResizeObserver(alignAddress);
  addressLayout.observe(center);
  addressLayout.observe(emailLink);
  alignAddress();

  const clearStatus = () => {
    clearTimeout(statusTimer);
    copyControl.classList.remove("is-copied");
    status.textContent = "";
    manualStatus.textContent = "";
  };
  copy.addEventListener("click", async () => {
    clearStatus();
    try {
      await navigator.clipboard.writeText(email);
      clearStatus();
      fallback.hidden = true;
      status.textContent = "Copied!";
      void status.offsetWidth; // Restart the fade on another click.
      copyControl.classList.add("is-copied");
      statusTimer = setTimeout(clearStatus, 1000);
    } catch {
      clearStatus();
      fallback.value = email;
      fallback.hidden = false;
      fallback.focus({ preventScroll: true });
      fallback.select();
      manualStatus.textContent = "Selected";
      statusTimer = setTimeout(clearStatus, 3000);
    }
  });

  const { reduce } = window.felixSite;
  const canvas = contact.querySelector(".contact-envelope-trail");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const interval = 46;
  const maxEnvelopes = 48;
  const lifetime = 1600;
  const envelopes = [];
  let previous = null;
  let remaining = interval;
  let frame = 0;
  let width = 0;
  let height = 0;

  function resize() {
    if (reduce.matches) return;
    const bounds = contact.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function render(time) {
    frame = 0;
    ctx.clearRect(0, 0, width, height);
    while (envelopes.length && time - envelopes[0].born >= lifetime) envelopes.shift();
    envelopes.forEach((envelope) => {
      const age = Math.max(0, time - envelope.born) / 1000;
      const progress = age * 1000 / lifetime;
      const turn = Math.cos(Math.PI * progress * 1.45);
      const size = envelope.size;
      const halfWidth = size / 2;
      const halfHeight = size * 0.34;

      ctx.save();
      ctx.translate(envelope.x + envelope.vx * age, envelope.y + envelope.vy * age + 24 * age ** 2);
      ctx.rotate(envelope.angle + envelope.spin * age);
      ctx.scale(Math.max(0.12, Math.abs(turn)), 1);
      ctx.globalAlpha = 0.95 * (1 - progress ** 1.25);
      ctx.fillStyle = turn >= 0 ? "#a9d18e" : "#7fa866";
      ctx.beginPath();
      ctx.roundRect(-halfWidth, -halfHeight, size, 2 * halfHeight, 2);
      ctx.fill();

      if (turn >= 0) {
        ctx.strokeStyle = "rgb(30 90 58 / 44%)";
        ctx.lineWidth = 0.8;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-halfWidth + 1, -halfHeight + 1);
        ctx.lineTo(0, halfHeight * 0.3);
        ctx.lineTo(halfWidth - 1, -halfHeight + 1);
        ctx.stroke();
      }
      ctx.restore();
    });
    if (envelopes.length) frame = requestAnimationFrame(render);
  }

  function emit(x, y, vx, vy, time) {
    if (envelopes.length >= maxEnvelopes) envelopes.shift();
    envelopes.push({
      x, y, born: time,
      vx: vx + (Math.random() - 0.5) * 34,
      vy: vy - 30 - Math.random() * 23,
      angle: (Math.random() - 0.5) * 1.3,
      spin: (Math.random() - 0.5) * 2.2,
      size: 21 + Math.random() * 15,
    });
    if (!frame) frame = requestAnimationFrame(render);
  }

  contact.addEventListener("pointermove", (event) => {
    if (reduce.matches || event.pointerType === "touch") return;
    const bounds = contact.getBoundingClientRect();
    const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, time: performance.now() };
    if (previous) {
      const dx = point.x - previous.x;
      const dy = point.y - previous.y;
      const distance = Math.hypot(dx, dy);
      const elapsed = Math.max(16, point.time - previous.time);
      const vx = Math.max(-32, Math.min(32, dx / elapsed * 43));
      const vy = Math.max(-16, Math.min(16, dy / elapsed * 22));

      for (; remaining <= distance; remaining += interval) {
        const fraction = remaining / distance;
        emit(previous.x + dx * fraction, previous.y + dy * fraction, vx, vy, point.time);
      }
      remaining -= distance;
    }
    previous = point;
  }, { passive: true });

  function resetPointer() {
    previous = null;
    remaining = interval;
  }
  contact.addEventListener("pointerleave", resetPointer);
  contact.addEventListener("pointerup", (event) => {
    if (reduce.matches || event.pointerType !== "touch") return;
    const bounds = contact.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const time = performance.now();
    for (let i = 0; i < 4; i++) emit(x, y, (i - 1.5) * 38, -(i % 2) * 20, time);
  }, { passive: true });
  window.addEventListener("scroll", resetPointer, { passive: true });

  reduce.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    envelopes.length = 0;
    resetPointer();
    ctx.clearRect(0, 0, width, height);
    resize();
  });
  new ResizeObserver(resize).observe(contact);
  resize();
})();
