// Felix Zhan: opening layout, page navigation, and shared motion settings.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  // one column (phones and portrait tablets)
  const phone = window.matchMedia("(max-width: 900px)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  const bar = document.querySelector("[data-bar]");
  const barName = bar.querySelector(".bar-name");
  const barSection = bar.querySelector(".bar-section");
  const barContact = bar.querySelector(".bar-contact");
  const name = document.querySelector(".name");
  const nameText = name.querySelector(".name-text");
  const field = document.querySelector(".field");
  const hero = field.closest(".hero");
  const bio = hero.querySelector(".bio");
  const sections = [...document.querySelectorAll("main > section")];
  const contact = document.getElementById("contact");

  // ---------- colour helpers ----------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixRGB = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const lum = (c) => {
    const [r, g, b] = c.map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const at = (stops, t) => {
    // stops: [[hex, 0..1], ...]
    if (t <= stops[0][1]) return hex(stops[0][0]);
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][1]) {
        const [c0, p0] = stops[i - 1];
        const [c1, p1] = stops[i];
        return mixRGB(hex(c0), hex(c1), (t - p0) / (p1 - p0 || 1));
      }
    }
    return hex(stops[stops.length - 1][0]);
  };
  const css = (stops) => stops.map(([c, p]) => `${c} ${(p * 100).toFixed(1)}%`).join(", ");

  // ---------- the field: one set of numbers for drawing and for sampling ----------
  const DEW = "#f1f5ee";
  const FIELD = {
    wide: {
      angle: 162,
      base: [["#0a2017", 0], ["#10301f", 0.3], ["#1f5337", 0.5], ["#6f9e5c", 0.68], ["#cfe1c3", 0.82]],
      fade: [0.72, 0.98],
    },
    phone: {
      angle: 172,
      base: [["#0a2017", 0], ["#10301f", 0.16], ["#1f5337", 0.3], ["#6f9e5c", 0.44], ["#cfe1c3", 0.58]],
      fade: [0.7, 0.97],
    },
  };
  const ORBS = {
    a: { at: [0.26, 0.74], stops: [["#6f9e5c", 0], ["#3f7350", 0.24], ["#1d4a33", 0.55], ["#11311f", 1]] },
    b: { at: [0.3, 0.2], stops: [["#f6faf2", 0], ["#e3eedb", 0.22], ["#c4dcb2", 0.44], ["#8db576", 0.7], ["#5b8c57", 1]] },
    c: { at: [0.62, 0.38], stops: [["#4f8153", 0], ["#2c5d40", 0.4], ["#163d2a", 0.75], ["#11311f", 1]] },
    d: { at: [0.7, 0.25], stops: [["#6f9e5c", 0], ["#3f7350", 0.35], ["#1d4a33", 0.8], ["#163d2a", 1]] },
  };
  const MASK = [0.66, 0.96]; // the spheres fade out over this part of the field
  const orbs = [...document.querySelectorAll(".orb")].map((el) => ({
    el,
    id: el.dataset.orb,
    depth: Number(el.dataset.depth),
    cx: 0,
    cy: 0,
    radius: 0,
    x: 0,
    y: 0,
    lightX: 0,
    lightY: 0,
  }));
  const orbGradient = ({ at: [x, y], stops }) =>
    `radial-gradient(circle at calc(${x * 100}% + var(--light-x, 0%)) calc(${y * 100}% + var(--light-y, 0%)), ${css(stops)})`;
  const paintField = () => {
    const f = phone.matches ? FIELD.phone : FIELD.wide;
    field.style.background = `linear-gradient(180deg, transparent ${f.fade[0] * 100}%, ${DEW} ${f.fade[1] * 100}%), linear-gradient(${f.angle}deg, ${css(f.base)})`;
    orbs.forEach(({ el, id }) => {
      el.style.background = orbGradient(ORBS[id === "b" ? "a" : id]);
      if (id === "b") el.style.setProperty("--revealed-gradient", orbGradient(ORBS.b));
    });
  };

  // The pale sphere is sized so it always holds the lead's top corners and
  // its crown clears the name, whatever the screen.
  // Wide screens: the text block sits low and to the right, and the pale
  // sphere is centred on it, a hair left and down (as Felix set it in the
  // circle tuner), 49.3 --u across, or more if the text would not fit.
  const placeTextAndSphere = () => {
    const el = document.querySelector(".orb-b");
    const W = field.clientWidth;
    const vh = window.innerHeight;
    const pad = parseFloat(getComputedStyle(hero).paddingLeft);
    const nameBottom = name.getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
    const w = bio.offsetWidth;
    const h = bio.offsetHeight;
    const left = W - pad - Math.max(16, W * 0.025) - w;
    const top = Math.max(nameBottom + 64, vh - 48 - h);
    bio.style.setProperty("--bio-x", `${left.toFixed(1)}px`);
    bio.style.setProperty("--bio-y", `${top.toFixed(1)}px`);
    if (document.documentElement.dataset.tuneB) return; // placed by hand in the tuner
    const cx = left + w * 0.465;
    const cy = top + h * 0.523;
    // room for the text's farthest corner, plus 40px
    const far = Math.max(...[left, left + w].flatMap((x) => [top, top + h].map((y) => Math.hypot(x - cx, y - cy))));
    const u = Math.min(W, 1.298 * vh) / 100; // the spheres' size unit (--u in base.css)
    const r = Math.max(24.65 * u, far + 40);
    el.style.width = `${2 * r}px`;
    el.style.left = `${cx - r}px`;
    el.style.top = `${cy - r}px`;
  };

  const placeOrbB = () => {
    const el = document.querySelector(".orb-b");
    if (!phone.matches) {
      placeTextAndSphere();
      return;
    }
    const lead = document.querySelector(".lead").getBoundingClientRect();
    const nameBox = name.getBoundingClientRect();
    const fr = field.getBoundingClientRect();
    const m = phone.matches ? 6 : 28; // room around the lead's corners
    const L = lead.left - fr.left - m;
    const R = lead.right - fr.left + m;
    const T = lead.top - fr.top - m;
    const crown = nameBox.bottom - fr.top + (phone.matches ? 26 : 20);
    // wide screens: its centre sits about three quarters across, as in
    // Felix's sketch; it grows if it must to hold the lead's corners
    const cx = phone.matches ? fr.width / 2 : fr.width * 0.737;
    const a = Math.max(cx - L, R - cx);
    const g = Math.max(24, T - crown);
    const r = Math.max(fr.width * (phone.matches ? 0.3 : 0.309), ((a * a + g * g) / (2 * g)) * 1.03);
    el.style.width = `${2 * r}px`;
    el.style.left = `${cx - r}px`;
    el.style.top = `${crown}px`;
  };

  // Wide screens: the name sits a little above a third of the way down the
  // first screen, as a hero would.
  const placeName = () => {
    if (phone.matches) {
      root.style.removeProperty("--name-top");
      return;
    }
    const h = name.offsetHeight;
    const top = Math.max(24, window.innerHeight * 0.27 - h / 2 - bar.offsetHeight);
    root.style.setProperty("--name-top", `${top.toFixed(1)}px`);
  };

  // How light the ground is under a point (document coordinates): the
  // field's gradients and spheres, as drawn; light sections after it,
  // and the contact section's forest-to-dew gradient.
  const CONTACT = [["#0f2a1d", 0], ["#1e5a3a", 0.34], ["#6f9e5c", 0.66], ["#cfe1c3", 0.86], ["#f1f5ee", 1]];
  const groundAt = (x, y) => {
    const fr = field.getBoundingClientRect();
    const top = fr.top + window.scrollY;
    const W = fr.width;
    const H = fr.height;
    if (y >= contact.offsetTop) return lum(at(CONTACT, clamp((y - contact.offsetTop) / contact.offsetHeight)));
    if (y >= hero.offsetTop + hero.offsetHeight) return lum(hex(DEW));
    const fx = x - fr.left;
    const fy = y - top;
    const f = phone.matches ? FIELD.phone : FIELD.wide;
    const rad = (f.angle * Math.PI) / 180;
    const sx = Math.sin(rad);
    const sy = -Math.cos(rad);
    const len = Math.abs(W * sx) + Math.abs(H * sy);
    const t = ((fx - W / 2) * sx + (fy - H / 2) * sy) / len + 0.5;
    let c = at(f.base, clamp(t));
    const mask = 1 - clamp((fy / H - MASK[0]) / (MASK[1] - MASK[0]));
    orbs.forEach((orb) => {
      const { id, radius } = orb;
      const cx = orb.cx + orb.x;
      const cy = orb.cy + orb.y;
      if (!radius || Math.hypot(x - cx, y - cy) > radius) return;
      const o = ORBS[id === "b" && !root.classList.contains("is-hero-revealed") ? "a" : id];
      const gx = cx + 2 * radius * (o.at[0] - 0.5 + orb.lightX / 100);
      const gy = cy + 2 * radius * (o.at[1] - 0.5 + orb.lightY / 100);
      const far = Math.hypot(radius + Math.abs(gx - cx), radius + Math.abs(gy - cy));
      c = mixRGB(c, at(o.stops, Math.hypot(x - gx, y - gy) / far), mask);
    });
    c = mixRGB(c, hex(DEW), clamp((fy / H - f.fade[0]) / (f.fade[1] - f.fade[0])));
    return lum(c);
  };
  // pale ink below this luminance, forest above (about where the two inks
  // have equal contrast), blended over a short band so nothing flickers
  const inkFor = (L) => smooth(clamp((L - 0.24) / 0.14));
  const tint = (el, docX, docY) => el.style.setProperty("--k", inkFor(groundAt(docX, docY)).toFixed(3));
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2 + window.scrollY];
  };

  // ---------- the name, fitted edge to edge, as an exact ink box ----------
  const canvas = document.createElement("canvas").getContext("2d");
  let ink = null; // the name's ink metrics per 100px of font size
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0";
  document.body.append(probe);
  const metrics = (el) => {
    const cs = getComputedStyle(el);
    canvas.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    if ("letterSpacing" in canvas)
      canvas.letterSpacing = `${(parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize)) * 100}px`;
    const text = nameText.textContent.toUpperCase();
    const m = canvas.measureText(text);
    // a canvas can't take font-variation-settings (the serif's optical
    // size), so scale its widths by what the page itself sets
    probe.textContent = text;
    probe.style.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    probe.style.letterSpacing = canvas.letterSpacing || "0px";
    probe.style.fontVariationSettings = cs.fontVariationSettings;
    probe.style.fontOpticalSizing = cs.fontOpticalSizing;
    const k = probe.getBoundingClientRect().width / m.width || 1;
    return {
      left: m.actualBoundingBoxLeft * k,
      width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * k,
      up: m.actualBoundingBoxAscent,
      // where the ink's top sits below the top of a line box of line-height 1
      drop:
        (100 - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 +
        m.fontBoundingBoxAscent -
        m.actualBoundingBoxAscent,
    };
  };
  let size = 0;
  const fitName = () => {
    ink = metrics(name);
    size = (100 * name.clientWidth) / ink.width;
    root.style.setProperty("--name-size", `${size.toFixed(2)}px`);
    name.style.height = `${((ink.up * size) / 100).toFixed(2)}px`;
    nameText.style.marginLeft = `${((ink.left * size) / 100).toFixed(2)}px`;
    nameText.style.marginTop = `${(-(ink.drop * size) / 100).toFixed(2)}px`;
  };

  // ---------- one frame: the name, the bar, the dashes ----------
  const dashes = [...document.querySelectorAll(".dash-item")].map((link) => ({
    link, index: sections.indexOf(document.getElementById(link.hash.slice(1))),
  })).filter(({ index }) => index >= 0);
  const label = document.querySelector("[data-section-label]");
  let current = -1;
  let labelTimer = 0;
  const setLabel = (text) => {
    clearTimeout(labelTimer);
    if (reduce.matches) {
      label.textContent = text;
      return;
    }
    label.classList.add("is-leaving");
    labelTimer = setTimeout(() => {
      label.textContent = text;
      label.classList.remove("is-leaving");
      label.classList.add("is-arriving");
      void label.offsetWidth;
      label.classList.remove("is-arriving");
    }, 180);
  };

  let frame = 0;
  const update = () => {
    frame = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;

    const aboutProgress = clamp((y - hero.offsetTop) / hero.offsetHeight);
    const nameInHeader = aboutProgress >= 0.5;
    const nameOpacity = reduce.matches ? Number(!nameInHeader) : clamp(1 - aboutProgress * 2);
    name.style.setProperty("--hero-name-opacity", nameOpacity.toFixed(3));
    root.classList.toggle("is-name-in-header", nameInHeader);

    // Over a mostly light ground the bar frosts (so text scrolling under it
    // never tangles with its own) and all of it turns forest; over the dark
    // field it stays clear and each bit takes its ink from the ground under it.
    const vw = window.innerWidth;
    const across = [0.08, 0.3, 0.5, 0.7, 0.92].map((f) => inkFor(groundAt(vw * f, y + bar.offsetHeight / 2)));
    const frost = smooth(clamp((across.reduce((a, b) => a + b, 0) / across.length - 0.35) / 0.3));
    bar.style.setProperty("--frost", frost.toFixed(3));
    bar.style.setProperty("--k", Math.max(frost, inkFor(groundAt(vw / 2, y + bar.offsetHeight))).toFixed(3));
    [barSection, barName, barContact].forEach((el) => {
      const [x, cy] = centre(el);
      el.style.setProperty("--k", Math.max(frost, inkFor(groundAt(x, cy))).toFixed(3));
    });
    tint(heroArrow, ...centre(heroArrow));
    dashes.forEach(({ link }) => tint(link, ...centre(link)));

    // at the foot of the page the bar steps aside: Contact carries its own
    const atContact = contact.getBoundingClientRect().top <= bar.offsetHeight;
    root.classList.toggle("is-foot", atContact);
    bar.inert = atContact || !root.classList.contains("is-hero-revealed");

    // which section is under the bar, and how far through each one you are
    let now = 0;
    sections.forEach((sec, i) => {
      if (sec.getBoundingClientRect().top <= bar.offsetHeight + 2) now = i;
    });
    const bottom = document.documentElement.scrollHeight - vh;
    if (y >= bottom - 1) now = sections.length - 1;
    if (now !== current) {
      current = now;
      root.dataset.currentSection = sections[now].id || "about";
      setLabel(sections[now].dataset.section);
      dashes.forEach(({ link, index }) => {
        link.classList.toggle("is-current", index === now);
        if (index === now) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    dashes.forEach(({ link, index }) => {
      const start = sections[index].offsetTop;
      const end = sections[index + 1]?.offsetTop ?? bottom;
      // A full-viewport last section has no additional scroll distance.
      const fill = y >= end - 1 ? 1 : clamp((y - start) / Math.max(1, end - start));
      link.style.setProperty("--fill", fill.toFixed(3));
    });
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });

  // ---------- gliding: the arrow, the dashes, back to top ----------
  const glideEase = (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2);
  let glideFrame = 0;
  const stopGlide = () => {
    cancelAnimationFrame(glideFrame);
    root.style.scrollSnapType = "";
  };
  const glideTo = (target) => {
    stopGlide();
    const from = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const to = clamp(target, 0, max);
    const dist = to - from;
    if (reduce.matches || Math.abs(dist) < 2) {
      window.scrollTo(0, to);
      return;
    }
    // snapping would fight a scripted glide, so it rests until we land
    root.style.scrollSnapType = "none";
    const duration = Math.min(1500, Math.max(700, 520 + Math.abs(dist) * 0.35));
    const t0 = performance.now();
    window.addEventListener("wheel", stopGlide, { once: true, passive: true });
    window.addEventListener("touchstart", stopGlide, { once: true, passive: true });
    const step = (t) => {
      const k = clamp((t - t0) / duration);
      window.scrollTo(0, from + dist * glideEase(k));
      if (k < 1) glideFrame = requestAnimationFrame(step);
      else root.style.scrollSnapType = "";
    };
    glideFrame = requestAnimationFrame(step);
  };

  let heroTimer = 0;
  const heroArrow = hero.querySelector(".hero-arrow");
  const finishIntro = () => root.classList.remove("is-hero-intro", "is-hero-entering");
  nameText.addEventListener("animationend", (event) => {
    if (event.animationName === "hero-name-enter") finishIntro();
  });
  reduce.addEventListener("change", (event) => { if (event.matches) revealHero(); });
  const arrowCanAdvance = () => root.classList.contains("is-hero-revealed") &&
    !heroArrow.getAnimations().some((animation) => animation.animationName === "hero-arrow-slide" &&
      (animation.playState === "running" || animation.pending));
  const updateArrowLabel = () => {
    heroArrow.setAttribute("aria-label", arrowCanAdvance() ? "Go to Research interests" : "Reveal About");
  };
  const revealHero = () => {
    if (root.classList.contains("is-hero-revealed")) return;
    clearTimeout(heroTimer);
    finishIntro();
    root.classList.add("is-hero-revealed");
    bio.inert = false;
    scheduleRotation();
    schedule();
    requestAnimationFrame(updateArrowLabel);
  };
  ["animationstart", "animationend", "animationcancel"].forEach((type) => {
    heroArrow.addEventListener(type, (event) => {
      if (type === "animationstart" && event.animationName === "hero-arrow-in") revealHero();
      if (event.animationName === "hero-arrow-slide") {
        requestAnimationFrame(updateArrowLabel);
        schedule();
      }
    });
  });
  window.addEventListener("wheel", revealHero, { once: true, passive: true });
  window.addEventListener("scroll", revealHero, { once: true, passive: true });
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (a === heroArrow && !arrowCanAdvance()) {
        if (reduce.matches) {
          revealHero();
        } else {
          const animations = heroArrow.getAnimations({ subtree: true });
          const fade = animations.find((animation) => animation.animationName === "hero-arrow-in");
          const crossfadeTime = fade?.effect.getTiming().delay;
          if (fade && fade.currentTime < crossfadeTime) {
            animations.forEach((animation) => { animation.currentTime = crossfadeTime; });
          }
        }
        return;
      }
      if (a.matches(".hero-arrow, .dash-item") || target.id === "contact" || target.id === "hero-name") {
        revealHero();
        target.focus({ preventScroll: true });
      }
      if (a.dataset.researchCard !== undefined) {
        window.siteGallery?.go(Number(a.dataset.researchCard), false);
        setTopicMenu(false);
        target.focus({ preventScroll: true });
      }
      glideTo(target.id === "hero-name" ? 0 : target.offsetTop);
      history.replaceState(null, "", a.getAttribute("href"));
    }),
  );
  document.querySelectorAll(".dash-top").forEach((b) => b.addEventListener("click", () => glideTo(0)));

  // The sphere follows the viewport. Its light responds locally, relative to its center.
  const travelDuration = 520;
  const travelX = { from: 0, target: 0, velocity: 0, startedAt: 0 };
  const travelY = { from: 0, target: 0, velocity: 0, startedAt: 0 };
  function easeTravel(axis, target, time) {
    const progress = reduce.matches ? 1 : clamp((time - axis.startedAt) / travelDuration);
    const remaining = 1 - progress;
    const distance = axis.target - axis.from;
    // A cubic path ends at rest and carries its velocity forward when the pointer moves again.
    const position = axis.from + distance * smooth(progress) +
      axis.velocity * travelDuration * progress * remaining ** 2;
    if (target !== axis.target) {
      const velocity = 6 * distance * progress * remaining / travelDuration +
        axis.velocity * remaining * (1 - 3 * progress);
      const direction = Math.sign(target - position);
      axis.velocity = direction * clamp(velocity * direction, 0, 3 * Math.abs(target - position) / travelDuration);
      axis.from = position;
      axis.target = target;
      axis.startedAt = time;
    }
    return position;
  }

  let pointer = null;
  let drift = 0;
  let lastDriftTime = 0;
  const driftStep = (time) => {
    const elapsed = lastDriftTime ? Math.min(48, time - lastDriftTime) : 16.7;
    lastDriftTime = time;
    const lightEase = reduce.matches ? 1 : 1 - Math.exp(-elapsed / 230);
    const aimX = pointer ? pointer.x / window.innerWidth - 0.5 : 0;
    const aimY = pointer ? pointer.y / window.innerHeight - 0.5 : 0;
    const x = easeTravel(travelX, aimX, time);
    const y = easeTravel(travelY, aimY, time);
    let moving = [travelX, travelY].some((axis) => axis.from !== axis.target && time - axis.startedAt < travelDuration);
    const settle = (current, target, ease) => {
      if (Math.abs(target - current) < 0.035) return target;
      moving = true;
      return lerp(current, target, ease);
    };
    orbs.forEach((orb) => {
      orb.x = x * orb.depth;
      orb.y = y * orb.depth;
      let pullX = 0;
      let pullY = 0;
      if (pointer && orb.radius) {
        const dx = (pointer.x - orb.cx - orb.x) / orb.radius;
        const dy = (pointer.y + window.scrollY - orb.cy - orb.y) / orb.radius;
        const distance = Math.hypot(dx, dy);
        const strength = 13.5 * (1 - smooth(clamp((distance - 0.8) / 1.35))) / Math.max(1, distance);
        pullX = dx * strength;
        pullY = dy * strength;
      }
      orb.lightX = settle(orb.lightX, pullX, lightEase);
      orb.lightY = settle(orb.lightY, pullY, lightEase);
      orb.el.style.setProperty("--dx", `${orb.x.toFixed(2)}px`);
      orb.el.style.setProperty("--dy", `${orb.y.toFixed(2)}px`);
      orb.el.style.setProperty("--light-x", `${orb.lightX.toFixed(2)}%`);
      orb.el.style.setProperty("--light-y", `${orb.lightY.toFixed(2)}%`);
    });
    schedule();
    drift = moving ? requestAnimationFrame(driftStep) : 0;
    if (!drift) lastDriftTime = 0;
  };
  const scheduleDrift = () => {
    if (!drift) drift = requestAnimationFrame(driftStep);
  };
  const releasePointer = () => {
    pointer = null;
    scheduleDrift();
  };
  hero.addEventListener("pointermove", (event) => {
    if (!fine.matches || reduce.matches || root.dataset.tune || root.classList.contains("is-hero-intro")) return;
    pointer = { x: event.clientX, y: event.clientY };
    scheduleDrift();
  }, { passive: true });
  hero.addEventListener("pointerleave", releasePointer);
  window.addEventListener("blur", releasePointer);
  window.addEventListener("scroll", () => { if (pointer) scheduleDrift(); }, { passive: true });
  fine.addEventListener("change", releasePointer);
  reduce.addEventListener("change", releasePointer);

  // ---------- the rotating area word ----------
  const rot = document.querySelector(".rot");
  const leadTopic = rot.parentElement;
  const words = [...rot.querySelectorAll(".rot-word")];
  const topicMenu = document.querySelector("#topic-menu");
  const choices = [...topicMenu.querySelectorAll(".topic-choice")];
  let w = 0;
  // The longest chip sets the slot width so the lead never reflows as it rotates.
  const sizeRot = () =>
    rot.style.setProperty(
      "--rot-w",
      `${Math.max(...words.map((x) => x.offsetWidth))}px`,
    );
  const turn = () => {
    const prev = words[w];
    w = (w + 1) % words.length;
    prev.classList.remove("is-on");
    prev.classList.add("is-off");
    setTimeout(() => prev.classList.remove("is-off"), 450);
    words[w].classList.add("is-on");
    rot.setAttribute("aria-label", `Choose a research area: ${choices[w].textContent}`);
  };
  let rotTimer = 0;
  const scheduleRotation = () => {
    clearInterval(rotTimer);
    if (root.classList.contains("is-hero-revealed") && !reduce.matches && topicMenu.hidden &&
        !rot.matches(":focus") && !rot.matches(":hover")) {
      rotTimer = setInterval(turn, 2400);
    }
  };
  const setTopicMenu = (open, selected = w) => {
    if (open) {
      w = selected;
      words.forEach((word, index) => {
        word.classList.remove("is-off");
        word.classList.toggle("is-on", index === w);
      });
      const before = (w + choices.length - 1) % choices.length;
      const after = (w + 1) % choices.length;
      topicMenu.append(choices[before], choices[w], choices[after]);
      rot.setAttribute("aria-label", `Choose a research area: ${choices[w].textContent}`);
    }
    topicMenu.hidden = !open;
    rot.tabIndex = open ? -1 : 0;
    rot.setAttribute("aria-expanded", String(open));
    if (open) choices[w].focus({ preventScroll: true });
    scheduleRotation();
  };
  rot.addEventListener("pointerenter", () => clearInterval(rotTimer));
  rot.addEventListener("pointerleave", scheduleRotation);
  rot.addEventListener("focus", () => clearInterval(rotTimer));
  rot.addEventListener("blur", scheduleRotation);
  reduce.addEventListener("change", scheduleRotation);
  rot.addEventListener("click", (event) => {
    const clicked = words.indexOf(event.target.closest(".rot-word"));
    setTopicMenu(topicMenu.hidden, clicked < 0 ? w : clicked);
  });
  topicMenu.addEventListener("focusout", (event) => {
    if (!topicMenu.hidden && !leadTopic.contains(event.relatedTarget)) setTopicMenu(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!topicMenu.hidden && !leadTopic.contains(event.target)) setTopicMenu(false);
  });
  leadTopic.addEventListener("keydown", (event) => {
    if (topicMenu.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setTopicMenu(false);
      rot.focus({ preventScroll: true });
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const links = [...topicMenu.children];
      const next = links.indexOf(document.activeElement) + (event.key === "ArrowUp" ? -1 : 1);
      links[clamp(next, 0, links.length - 1)].focus({ preventScroll: true });
    }
  });

  // ---------- pose data for the dance archive ----------
  const POSES = [
    { name: "Arabesque", pts: [[28.3, 28.4], [33, 45], [41, 47], [25, 43], [56, 43], [12, 33], [71, 39], [3, 22], [49, 81], [38, 82], [71, 71], [39, 109], [93, 59], [40, 137]] },
    { name: "Passé", pts: [[51, 24.8], [51, 40.5], [60, 41], [42, 40], [67, 24], [31, 53], [73, 8], [40, 68], [57, 80], [45, 80], [58, 108], [30, 98], [58, 136], [55, 106]] },
    { name: "Fifth position, arms up", pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [65, 23], [35, 23], [54, 9], [46, 9], [56, 80], [44, 80], [54, 108], [46, 108], [52, 136], [48, 136]] },
    { name: "First position", pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [64, 58], [36, 58], [56, 72], [44, 72], [56, 80], [44, 80], [57, 108], [43, 108], [55, 136], [45, 136]] },
    { name: "Second position, arms open", pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [76, 44], [24, 44], [93, 47], [7, 47], [56, 80], [44, 80], [64, 107], [36, 107], [70, 136], [30, 136]] },
    { name: "Curtsy", pts: [[47, 39], [50, 54], [59, 57], [40, 56], [74, 70], [26, 68], [88, 64], [12, 62], [57, 92], [43, 91], [71, 109], [30, 108], [54, 137], [66, 131]] },
  ];
  const EDGES = [[12, 10], [10, 8], [13, 11], [11, 9], [8, 9], [2, 8], [3, 9], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [0, 1]];
  // ---------- layout ----------
  const layout = () => {
    paintField();
    fitName();
    placeName();
    name.style.setProperty("--hero-name-travel", `${Math.max(0, window.innerHeight - name.offsetTop)}px`);
    hero.style.setProperty("--hero-name-bottom", `${name.offsetTop + name.offsetHeight}px`);
    sizeRot();
    placeOrbB();
    orbs.forEach((orb) => {
      const rect = orb.el.getBoundingClientRect();
      orb.radius = rect.width / 2;
      orb.cx = rect.left + orb.radius - orb.x;
      orb.cy = rect.top + window.scrollY + orb.radius - orb.y;
    });
    update();
  };

  window.felixSite = { POSES, EDGES, reduce };

  paintField();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    layout();
    if (window.scrollY > 0) revealHero();
    if (root.classList.contains("is-hero-intro")) root.classList.add("is-hero-entering");
    if (reduce.matches && !root.classList.contains("is-hero-revealed")) heroTimer = setTimeout(revealHero, 1500);
  });
  window.addEventListener("resize", () => requestAnimationFrame(layout));
})();
