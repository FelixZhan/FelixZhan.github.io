// Hovering (or tabbing to) a link shows a small card of where it goes: the
// page's own preview picture where there is one, otherwise its name.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = matchMedia("(hover: hover) and (pointer: fine)");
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
    const profile = link.href === email || link.href === linkedin;
    const pdf = link.pathname.toLowerCase().endsWith(".pdf");
    const section = link.getAttribute("href").startsWith("#");
    const host = link.hostname.replace(/^www\./, "");
    const name = link.dataset.ogSite || (link.protocol === "mailto:" ? "Email" :
      link.href === linkedin ? "LinkedIn" : pdf ? "PDF document" : host);
    const linkText = link.textContent.trim();
    const label = link.dataset.ogTitle || (link.href === email ? displayedEmail :
      link.href === linkedin ? host + link.pathname : linkText);
    const action = pdf ? "Open the PDF" : link.hostname === "doi.org" ? "Open the paper" :
      link.protocol === "mailto:" ? "Open your mail app" : section ? "Go to this section" : "Visit the website";
    return { profile, name, label, action };
  }

  // Open Graph images, placement, and pointer-follow behavior.
  const mediaFor = new Map();
  function typeCard({ name, action }) {
    const block = document.createElement("div");
    block.className = "og-type";
    block.innerHTML = '<span class="og-type-name"></span><span class="og-type-sub"></span>';
    block.firstElementChild.textContent = name;
    block.lastElementChild.textContent = action;
    return block;
  }

  function profileCard() {
    const block = document.createElement("div");
    block.className = "og-profile";
    block.innerHTML = '<span class="og-banner"></span><img class="og-avatar" alt=""><span class="og-who"><span class="og-name">Felix Zhan</span><span class="og-role">PhD student, MIT EECS</span></span>';
    const portrait = document.querySelector(".portrait img");
    const avatar = block.querySelector("img");
    avatar.addEventListener("error", () => avatar.remove(), { once: true });
    avatar.src = portrait.currentSrc || portrait.src;
    return block;
  }

  function getMedia(link, descriptor) {
    if (mediaFor.has(link.href)) return mediaFor.get(link.href);
    if (descriptor.profile || !link.dataset.og || link.dataset.og === "paper") {
      const content = descriptor.profile ? profileCard() : typeCard(descriptor);
      mediaFor.set(link.href, content);
      return content;
    }

    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.classList.toggle("og-contain", link.dataset.ogFit === "contain");
    image.addEventListener("error", () => {
      const fallback = typeCard(descriptor);
      mediaFor.set(link.href, fallback);
      if (media.firstElementChild === image) media.replaceChildren(fallback);
    }, { once: true });
    mediaFor.set(link.href, image);
    image.src = link.dataset.og;
    return image;
  }

  let active = null;
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let frame = 0;
  function follow() {
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    frame = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 ? requestAnimationFrame(follow) : 0;
  }

  function moveTo(px, py, jump = false) {
    const { offsetWidth: width, offsetHeight: height } = card;
    const maxX = document.documentElement.clientWidth - width - 12;
    const maxY = window.innerHeight - height - 12;
    const left = px + 18 <= maxX ? px + 18 : px - width - 18;
    const top = py + 22 <= maxY ? py + 22 : py - height - 18;
    tx = Math.max(12, Math.min(maxX, left));
    ty = Math.max(12, Math.min(maxY, top));
    if (jump || reduce.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      x = tx;
      y = ty;
      card.style.transform = `translate(${x}px, ${y}px)`;
    } else if (!frame) {
      frame = requestAnimationFrame(follow);
    }
  }

  function open(link, px, py) {
    active = link;
    const descriptor = describe(link);
    media.replaceChildren(getMedia(link, descriptor));
    site.textContent = descriptor.name;
    title.textContent = descriptor.label;
    moveTo(px, py, true);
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
    return target.closest?.('a[href^="https://"], a[href^="http://"], a[href^="mailto:"], a[href$=".pdf"], a[href^="#"][data-og]');
  }

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch" || !canHover.matches) return;
    const link = previewLink(event.target);
    if (!link || link.contains(event.relatedTarget) || link.hasAttribute("data-link-activated")) return;
    open(link, event.clientX, event.clientY);
  });
  document.addEventListener("pointermove", (event) => {
    if (active?.contains(event.target)) moveTo(event.clientX, event.clientY);
  });
  document.addEventListener("focusin", (event) => {
    const link = previewLink(event.target);
    if (!link?.matches(":focus-visible")) return;
    const bounds = link.getBoundingClientRect();
    open(link, bounds.left, bounds.bottom);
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

  window.addEventListener("scroll", () => close(), { passive: true });
  window.addEventListener("resize", () => close());
  window.addEventListener("blur", () => close());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
})();
