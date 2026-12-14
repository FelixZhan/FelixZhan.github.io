(() => {
  const research = document.querySelector("#research");
  const gallery = research.querySelector(".research-gallery");
  const deck = gallery.querySelector(".research-deck");
  const cards = [...deck.querySelectorAll(".research-card")];
  const tabs = [...gallery.querySelectorAll('[role="tab"]')];
  const previous = gallery.querySelector("[data-previous]");
  const next = gallery.querySelector("[data-next]");
  const { reduce } = window.felixSite;
  const desktop = matchMedia("(min-width: 901px)");
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  let active = 1;
  let position = active;
  let spacing = 0;
  let frame = 0;
  let drag = null;
  let ignoreClickUntil = 0;

  function renderCards() {
    cards.forEach((card, index) => {
      const offset = index - position;
      const distance = Math.abs(offset);
      const near = Math.min(1, distance);
      const far = Math.max(0, distance - 1);
      const opacity = clamp((2.05 - distance) / 0.45, 0, 1);
      card.style.setProperty("--card-shift", `${Math.sign(offset) * (near + far * 0.35) * spacing}px`);
      card.style.setProperty("--card-turn", `${-Math.sign(offset) * near * 16}deg`);
      card.style.setProperty("--card-scale", 1 - near * 0.14 - far * 0.05);
      card.style.setProperty("--card-veil", near * 0.42);
      card.style.setProperty("--card-opacity", opacity);
      card.style.setProperty("--card-layer", Math.round(30 - distance * 10));
      card.style.visibility = opacity === 0 ? "hidden" : "";
    });
  }

  function go(index, animate = true, initialVelocity = 0) {
    active = clamp(Math.round(index), 0, cards.length - 1);
    cards.forEach((card, cardIndex) => {
      const selected = cardIndex === active;
      card.classList.toggle("is-active", selected);
      card.setAttribute("aria-hidden", String(!selected));
      card.firstElementChild.inert = !selected;
      tabs[cardIndex].setAttribute("aria-selected", String(selected));
      tabs[cardIndex].tabIndex = selected ? 0 : -1;
    });
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;

    cancelAnimationFrame(frame);
    if (!animate || reduce.matches || position === active) {
      position = active;
      renderCards();
      return;
    }

    let velocity = clamp(initialVelocity, -6, 6);
    let previousTime = performance.now();
    const settle = (time) => {
      const elapsed = Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      velocity += (190 * (active - position) - 25 * velocity) * elapsed;
      position += velocity * elapsed;
      if (Math.abs(position - active) < 0.002 && Math.abs(velocity) < 0.02) {
        position = active;
        renderCards();
        return;
      }
      renderCards();
      frame = requestAnimationFrame(settle);
    };
    frame = requestAnimationFrame(settle);
  }

  tabs.forEach((tab, index) => tab.addEventListener("click", () => go(index)));
  previous.addEventListener("click", () => go(active - 1));
  next.addEventListener("click", () => go(active + 1));
  gallery.addEventListener("keydown", (event) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    go(active + direction);
    if (event.target.getAttribute("role") === "tab") tabs[active].focus();
  });

  function moveDrag(x, y, time, capture) {
    const dx = x - drag.x;
    const dy = y - drag.y;
    if (!drag.moving) {
      if (Math.abs(dy) >= 6 && Math.abs(dy) > Math.abs(dx)) {
        drag = null;
        return false;
      }
      if (Math.abs(dx) < 6) return false;
      cancelAnimationFrame(frame);
      capture?.();
      deck.classList.add("is-dragging");
      Object.assign(drag, { moving: true, from: position, last: position, time, velocity: 0 });
    }
    const raw = drag.from - dx / Math.max(spacing * 1.6, 1);
    const edge = clamp(raw, 0, cards.length - 1);
    const excess = raw - edge;
    position = edge + excess / (1 + Math.abs(excess) * 5);
    const elapsed = time - drag.time;
    if (elapsed >= 8) {
      drag.velocity = (position - drag.last) / elapsed * 1000;
      drag.last = position;
      drag.time = time;
    }
    renderCards();
    return true;
  }
  function finishDrag(endTime, commit, touchDistance = null) {
    const { moving, velocity, time } = drag;
    drag = null;
    if (!moving) return;
    deck.classList.remove("is-dragging");
    ignoreClickUntil = performance.now() + 300;
    if (!commit) {
      go(active);
      return;
    }
    const momentum = endTime - time < 100 ? velocity : 0;
    if (touchDistance !== null) {
      const threshold = Math.min(44, deck.clientWidth * 0.13);
      const step = Math.abs(touchDistance) >= threshold ? -Math.sign(touchDistance) : 0;
      go(active + step, true, momentum);
      return;
    }
    go(position + clamp(momentum * 0.16, -0.65, 0.65), true, momentum);
  }
  deck.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || !event.isPrimary || event.button !== 0 || drag) return;
    drag = { kind: "pointer", id: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
  });
  deck.addEventListener("dragstart", (event) => event.preventDefault());
  deck.addEventListener("pointermove", (event) => {
    if (drag?.kind !== "pointer" || drag.id !== event.pointerId) return;
    moveDrag(event.clientX, event.clientY, event.timeStamp, () => deck.setPointerCapture(event.pointerId));
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    deck.addEventListener(type, (event) => {
      if (drag?.kind === "pointer" && drag.id === event.pointerId) finishDrag(event.timeStamp, type === "pointerup");
    });
  }
  deck.addEventListener("pointerleave", () => { if (drag?.kind === "pointer" && !drag.moving) drag = null; });

  deck.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      if (drag?.kind === "touch") finishDrag(event.timeStamp, false);
      return;
    }
    if (drag) return;
    const touch = event.changedTouches[0];
    drag = { kind: "touch", id: touch.identifier, x: touch.clientX, y: touch.clientY, moving: false };
  }, { passive: true });
  deck.addEventListener("touchmove", (event) => {
    if (drag?.kind !== "touch") return;
    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === drag.id);
    if (!touch) return;
    if (moveDrag(touch.clientX, touch.clientY, event.timeStamp) && event.cancelable) event.preventDefault();
  }, { passive: false });
  for (const type of ["touchend", "touchcancel"]) {
    deck.addEventListener(type, (event) => {
      if (drag?.kind !== "touch") return;
      const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === drag.id);
      if (touch) finishDrag(event.timeStamp, type === "touchend", touch.clientX - drag.x);
    }, { passive: true });
  }
  deck.addEventListener("click", (event) => {
    if (performance.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const card = event.target.closest(".research-card");
    if (card && card !== cards[active]) go(cards.indexOf(card));
  }, true);

  gallery.querySelectorAll(".read-more").forEach((button) => {
    const label = button.querySelector(".button-label");
    const long = document.getElementById(button.getAttribute("aria-controls"));
    const copy = long.parentElement;
    const summary = copy.querySelector(".card-statement");
    let requested = false;
    let animation = null;
    const showCopy = (expanded) => {
      summary.hidden = expanded;
      long.hidden = !expanded;
      button.setAttribute("aria-expanded", String(expanded));
      label.textContent = expanded ? "Read less" : "Read more";
    };
    button.addEventListener("click", async () => {
      requested = !requested;
      const expanded = requested;
      const opacity = Number(getComputedStyle(copy).opacity);
      animation?.cancel();
      animation = null;
      if (reduce.matches || !copy.animate) {
        showCopy(expanded);
        return;
      }
      const fadeOut = copy.animate([{ opacity }, { opacity: 0 }], { duration: 195, easing: "ease-in", fill: "forwards" });
      animation = fadeOut;
      try {
        await fadeOut.finished;
      } catch (error) {
        if (error.name !== "AbortError") throw error;
        return;
      }
      if (animation !== fadeOut) return;
      showCopy(expanded);
      const fadeIn = copy.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
      animation = fadeIn;
      fadeOut.cancel();
      try {
        await fadeIn.finished;
      } catch (error) {
        if (error.name !== "AbortError") throw error;
      }
      if (animation === fadeIn) animation = null;
    });
  });

  const accordion = research.querySelector(".research-accordion");
  const toggles = [...accordion.querySelectorAll(".accordion-toggle")];
  const panels = toggles.map((toggle) => document.getElementById(toggle.getAttribute("aria-controls")));
  const publicationBody = research.querySelector(".publication-list");
  const headingText = document.createRange();
  headingText.selectNodeContents(document.querySelector("#research-title"));
  function measureLayout() {
    const heading = headingText.getBoundingClientRect();
    const galleryBox = gallery.getBoundingClientRect();
    const centerDifference = (heading.left + heading.right - galleryBox.left - galleryBox.right) / 2;
    const sideRoom = (deck.clientWidth - cards[0].offsetWidth) / 2;
    deck.style.setProperty("--research-heading-offset", `${clamp(centerDifference, -sideRoom, sideRoom)}px`);

    // Subtract the three live panel heights and add the natural publications
    // height back, so the card always uses the original accordion configuration.
    const closedHeight = accordion.getBoundingClientRect().height - panels.reduce(
      (sum, panel) => sum + panel.getBoundingClientRect().height, 0,
    );
    const matchedHeight = closedHeight + publicationBody.getBoundingClientRect().height;
    gallery.style.setProperty("--initial-accordion-height", `${matchedHeight}px`);
    // On narrow screens, the single-column card can need more room than the
    // publications. Keep both heights equal without compressing either list.
    const publicationRoom = Math.max(0, deck.getBoundingClientRect().height - matchedHeight);
    accordion.style.setProperty("--publication-room", `${publicationRoom}px`);
    spacing = (deck.clientWidth - cards[0].offsetWidth * 0.86 * Math.cos(16 * Math.PI / 180)) / 2;
    renderCards();
  }
  const layoutObserver = new ResizeObserver(measureLayout);
  layoutObserver.observe(gallery);
  layoutObserver.observe(publicationBody);
  function setPanel(index) {
    toggles.forEach((button, i) => {
      const expanded = i === index;
      button.setAttribute("aria-expanded", String(expanded));
      panels[i].classList.toggle("is-open", expanded);
      panels[i].inert = !expanded;
    });
  }
  toggles.forEach((toggle, index) => {
    layoutObserver.observe(toggle);
    toggle.addEventListener("click", () => {
      setPanel(toggle.getAttribute("aria-expanded") === "true" ? -1 : index);
    });
  });
  function restorePanelLink() {
    const section = document.getElementById(location.hash.slice(1));
    const index = toggles.findIndex((toggle) => toggle.closest(".accordion-item") === section);
    if (index < 0) return;
    accordion.classList.add("is-restoring");
    setPanel(index);
    section.scrollIntoView();
    requestAnimationFrame(() => accordion.classList.remove("is-restoring"));
  }
  document.fonts.ready.then(restorePanelLink);
  window.addEventListener("hashchange", restorePanelLink);

  function setupRecordHighlight(list, scrollThrough = false) {
    const records = [...list.querySelectorAll(".record-button")];
    let current = 0;
    function highlight(index) {
      current = index;
      records.forEach((record, i) => record.classList.toggle("is-current", i === current));
      list.style.setProperty("--record-highlight-top", `${records[index].offsetTop}px`);
      list.style.setProperty("--record-highlight-height", `${records[index].offsetHeight}px`);
    }
    records.forEach((record, index) => {
      record.addEventListener("focus", () => highlight(index));
      record.addEventListener("pointerenter", () => { if (desktop.matches) highlight(index); });
    });
    new ResizeObserver(() => highlight(current)).observe(list);
    if (!scrollThrough) return;

    let previousWheel = -Infinity;
    let consumedWheel = false;
    list.addEventListener("wheel", (event) => {
      if (!desktop.matches || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (event.timeStamp - previousWheel > 140) {
        const next = current + Math.sign(event.deltaY);
        consumedWheel = next >= 0 && next < records.length;
        if (consumedWheel) highlight(next);
      }
      previousWheel = event.timeStamp;
      if (consumedWheel) event.preventDefault();
    }, { passive: false });
  }
  setupRecordHighlight(research.querySelector(".accordion-records"));
  setupRecordHighlight(research.querySelector(".experience-list"), true);

  const dialog = document.querySelector("#research-detail");
  const detailTitle = dialog.querySelector("#detail-title");
  const detailBody = dialog.querySelector(".detail-body");
  let opener = null;
  research.addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail]");
    if (!button) return;
    const content = document.getElementById(button.dataset.detail);
    opener = button;
    detailTitle.textContent = content.dataset.title;
    detailBody.replaceChildren(content.content.cloneNode(true));
    dialog.showModal();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  measureLayout();
  go(1, false);
  window.siteGallery = { go };
})();
