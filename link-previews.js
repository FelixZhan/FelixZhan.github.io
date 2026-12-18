// Hovering (or tabbing to) a link shows a small card of where it goes: the
// page's own preview picture where there is one, otherwise its name.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const card = document.createElement("div");
  card.className = "og";
  card.setAttribute("aria-hidden", "true");
  card.innerHTML =
    '<div class="og-media"></div><div class="og-text"><span class="og-site"></span><span class="og-title"></span></div>';
  document.body.append(card);

  const media = card.querySelector(".og-media");
  const site = card.querySelector(".og-site");
  const title = card.querySelector(".og-title");
  const email = document.querySelector("#contact-title a").href;
  const displayedEmail = document.querySelector(".contact-email").textContent.trim();
  const linkedin = document.querySelector('.links a[href*="linkedin.com"]').href;

  function describe(link) {
    const profile = link.href === email || link.href === linkedin || link.hostname === "scholar.google.com";
    const pdf = link.pathname.toLowerCase().endsWith(".pdf");
    const host = link.hostname.replace(/^www\./, "");
    const name = link.dataset.ogSite || (link.protocol === "mailto:" ? "Email" :
      link.href === linkedin ? "LinkedIn" : pdf ? "PDF document" : host);
    const linkText = link.textContent.trim();
    const label = link.dataset.ogTitle || (link.href === email ? displayedEmail :
      link.href === linkedin ? host + link.pathname : linkText);
    return { profile, name, label };
  }

  const mediaFor = new Map();
  function profileCard() {
    const block = document.createElement("div");
    block.className = "og-profile";
    block.innerHTML = '<img class="og-avatar" alt=""><span class="og-who"><span class="og-name">Felix Zhan</span><span class="og-role">PhD student, MIT EECS</span></span>';
    const portrait = document.querySelector(".portrait img");
    const avatar = block.querySelector("img");
    avatar.addEventListener("error", () => avatar.remove(), { once: true });
    avatar.src = portrait.currentSrc || portrait.src;
    return block;
  }

  // The original contact photo uses the serif headline from the other studies.
  const contactPreview = document.createElement("div");
  contactPreview.className = "og-contact";
  contactPreview.innerHTML = '<div class="grain"></div><div class="og-contact-title">Drop me an <u>email</u></div>';

  function getMedia(link, descriptor) {
    if (link.hash === "#contact") return contactPreview;
    if (mediaFor.has(link.href)) return mediaFor.get(link.href);
    if (descriptor.profile) {
      const profile = profileCard();
      mediaFor.set(link.href, profile);
      return profile;
    }
    if (!link.dataset.og || link.dataset.og === "paper") return null;

    // Keep text-only previews compact, including while a picture loads.
    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.classList.toggle("og-contain", link.dataset.ogFit === "contain");
    mediaFor.set(link.href, null);
    image.addEventListener("load", () => {
      mediaFor.set(link.href, image);
      if (active?.href === link.href) {
        media.replaceChildren(image);
        moveTo(anchor.x, anchor.y, true, anchor.top);
      }
    }, { once: true });
    image.src = link.dataset.og;
    return null;
  }

  const anchor = { x: 0, y: 0, top: 0 };
  let active = null;
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let frame = 0;
  let previous = 0;
  function follow(now) {
    // Match the original 60 Hz response across different refresh rates.
    const blend = 1 - 0.78 ** (Math.max(0, now - previous) * 0.06);
    previous = now;
    x += (tx - x) * blend;
    y += (ty - y) * blend;
    card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    frame = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 ? requestAnimationFrame(follow) : 0;
  }

  function moveTo(px, py, jump = false, linkTop = py) {
    anchor.x = px;
    anchor.y = py;
    anchor.top = linkTop;
    const { offsetWidth: width, offsetHeight: height } = card;
    const maxX = document.documentElement.clientWidth - width - 12;
    const maxY = window.innerHeight - height - 12;
    const left = px + 18 <= maxX ? px + 18 : px - width - 18;
    const top = py + 22 <= maxY ? py + 22 : linkTop - height - 18;
    tx = Math.max(12, Math.min(maxX, left));
    ty = Math.max(12, Math.min(maxY, top));
    if (jump || reduce.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      x = tx;
      y = ty;
      card.style.transform = `translate(${x}px, ${y}px)`;
    } else if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(follow);
    }
  }

  function open(link, px, py, linkTop = py) {
    if (document.querySelector(".topicPicker.expanded")) return;
    // Modal links need their preview in the same top layer as the dialog.
    const host = link.closest("dialog") || document.body;
    if (card.parentNode !== host) host.append(card);
    active = link;
    const descriptor = describe(link);
    const content = getMedia(link, descriptor);
    media.replaceChildren();
    if (content) media.append(content);
    const year = link.dataset.ogYear || link.querySelector("small")?.textContent.match(/\d{4}$/)?.[0];
    site.textContent = year ? descriptor.name + "\u00a0·\u00a0" + year : descriptor.name;
    title.textContent = descriptor.label;
    title.classList.toggle("og-paper", link.hostname === "doi.org");
    moveTo(px, py, true, linkTop);
    card.classList.add("is-open");
  }

  function close(link = active) {
    if (active !== link || !active) return;
    active = null;
    cancelAnimationFrame(frame);
    frame = 0;
    card.classList.remove("is-open");
  }

  function previewLink(target) {
    const link = target.closest?.("a[href]");
    if (!link) return null;
    if (link.getAttribute("href").startsWith("#") && !link.dataset.og) return null;
    return /^(https?:|mailto:)$/.test(link.protocol) ? link : null;
  }

  // Closing the menu can put a paper under a stationary cursor.
  // Only actual movement over the link should reveal its preview.
  document.addEventListener("pointermove", (event) => {
    // A trackpad can be present even when the primary pointer is a touchscreen.
    if (event.pointerType === "touch" || event.buttons) return;
    const link = previewLink(event.target);
    if (!link || link.hasAttribute("data-link-activated")) return;
    if (link === active) moveTo(event.clientX, event.clientY);
    else open(link, event.clientX, event.clientY);
  });
  document.addEventListener("focusin", (event) => {
    const link = previewLink(event.target);
    if (!link?.matches(":focus-visible")) return;
    requestAnimationFrame(() => {
      if (!link.matches(":focus-visible")) return;
      const bounds = link.getBoundingClientRect();
      open(link, bounds.left, bounds.bottom, bounds.top);
    });
  });
  document.addEventListener("focusout", (event) => { if (event.target === active) close(); });

  // A clicked link rests even if a new tab opens under a stationary mouse.
  // Keep keyboard focus rings and allow the next fresh hover as usual.
  function activateLink(event) {
    const link = event.target.closest?.("a[href]");
    if (!link || (event.type === "auxclick" && event.button !== 1)) return;
    close();
    if (event.detail > 0) link.setAttribute("data-link-activated", "");
  }
  document.addEventListener("click", activateLink, true);
  document.addEventListener("auxclick", activateLink, true);
  document.addEventListener("pointerout", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link || link.contains(event.relatedTarget)) return;
    close(link);
    link.removeAttribute("data-link-activated");
  });

  document.addEventListener("scroll", () => {
    if (active?.matches(":focus-visible")) {
      const rect = active.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        moveTo(rect.left, rect.bottom, true, rect.top);
        return;
      }
    }
    close();
  }, { passive: true, capture: true });
  document.addEventListener("close", () => close(), true);
  document.addEventListener("pointerdown", () => close(), true);
  window.addEventListener("resize", () => close());
  window.addEventListener("blur", () => close());
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !active) return;
    if (active.matches(":hover")) active.setAttribute("data-link-activated", "");
    close();
  });
})();
