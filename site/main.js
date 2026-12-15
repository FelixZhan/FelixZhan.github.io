// Felix Zhan: the first screen. A static field of spheres, the name fitted
// edge to edge, and the name shrinking into the header as you scroll.
(() => {
  const root = document.documentElement;
  root.classList.add("js"); // site.css hides the in-page name for the flying copy
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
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
  const fly = document.querySelector(".fly");
  const flyName = fly.querySelector(".fly-name");
  const field = document.querySelector(".field");
  const sections = [...document.querySelectorAll("main > section")];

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
  const orbEls = [...document.querySelectorAll(".orb")];
  const paintField = () => {
    const f = phone.matches ? FIELD.phone : FIELD.wide;
    field.style.background = `linear-gradient(180deg, transparent ${f.fade[0] * 100}%, ${DEW} ${f.fade[1] * 100}%), linear-gradient(${f.angle}deg, ${css(f.base)})`;
    orbEls.forEach((el) => {
      const o = ORBS[el.dataset.orb];
      el.style.background = `radial-gradient(circle at ${o.at[0] * 100}% ${o.at[1] * 100}%, ${css(o.stops)})`;
    });
  };

  // The pale sphere is sized so it always holds the lead's top corners and
  // its crown clears the name, whatever the screen.
  // Wide screens: the text block sits low and to the right, and the pale
  // sphere is centred on it, a hair left and down (as Felix set it),
  // 49.3 --u across, or more if the text would not fit.
  const placeTextAndSphere = () => {
    const bio = document.querySelector(".bio");
    const el = document.querySelector(".orb-b");
    const heroEl = document.querySelector(".hero");
    const W = field.clientWidth;
    const vh = window.innerHeight;
    const pad = parseFloat(getComputedStyle(heroEl).paddingLeft);
    const nameBottom = name.getBoundingClientRect().bottom - heroEl.getBoundingClientRect().top;
    const w = bio.offsetWidth;
    const h = bio.offsetHeight;
    const left = W - pad - Math.max(16, W * 0.025) - w;
    const top = Math.max(nameBottom + 64, vh - 48 - h);
    bio.style.setProperty("--bio-x", `${left.toFixed(1)}px`);
    bio.style.setProperty("--bio-y", `${top.toFixed(1)}px`);
    bio.style.translate = "none"; // placed by its top now (see site.css)
    const cx = left + w * 0.465;
    const cy = top + h * 0.523;
    // room for the text's farthest corner, plus 40px
    const far = Math.max(...[left, left + w].flatMap((x) => [top, top + h].map((y) => Math.hypot(x - cx, y - cy))));
    const u = Math.min(W, 1.298 * vh) / 100; // the spheres' size unit (site.css, --u)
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
  // and the contact section's forest-to-dew gradient (as in site.css).
  const CONTACT = [["#0f2a1d", 0], ["#1e5a3a", 0.34], ["#6f9e5c", 0.66], ["#cfe1c3", 0.86], ["#f1f5ee", 1]];
  const groundAt = (x, y) => {
    const fr = field.getBoundingClientRect();
    const top = fr.top + window.scrollY;
    const W = fr.width;
    const H = fr.height;
    const contact = document.getElementById("contact");
    if (y >= contact.offsetTop) return lum(at(CONTACT, clamp((y - contact.offsetTop) / contact.offsetHeight)));
    if (y > top + H) return lum(hex(DEW));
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
    orbEls.forEach((el) => {
      if (getComputedStyle(el).display === "none") return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + window.scrollY + r.height / 2;
      if (Math.hypot(x - cx, y - cy) > r.width / 2) return;
      const o = ORBS[el.dataset.orb];
      const gx = r.left + o.at[0] * r.width;
      const gy = r.top + window.scrollY + o.at[1] * r.height;
      const far = Math.max(
        ...[[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]].map(([px, py]) =>
          Math.hypot(px - gx, py + window.scrollY - gy),
        ),
      );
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
    [nameText, flyName].forEach((el) => {
      el.style.marginLeft = `${((ink.left * size) / 100).toFixed(2)}px`;
      el.style.marginTop = `${(-(ink.drop * size) / 100).toFixed(2)}px`;
    });
  };

  // ---------- the name shrinks into the bar as you scroll ----------
  let start = null; // the name's ink box at the top of the page (document)
  let dock = null; // the docked name's ink box in the bar (viewport)
  // The bar sets the name in Inter Tight, so the serif lands on the bar
  // name's footprint: the same ink width, centred on its ink, then the two
  // cross-fade.
  const measureFly = () => {
    const r = name.getBoundingClientRect();
    start = { left: r.left, top: r.top + window.scrollY, width: r.width, height: r.height };
    const d = barName.getBoundingClientRect();
    const ds = parseFloat(getComputedStyle(barName).fontSize);
    const bm = metrics(barName);
    const inkW = (bm.width * ds) / 100;
    const inkH = (bm.up * ds) / 100;
    const scale = inkW / start.width;
    dock = {
      left: d.left - (bm.left * ds) / 100,
      top: d.top + (bm.drop * ds) / 100 + (inkH - start.height * scale) / 2,
      scale,
    };
    root.classList.add("has-fly");
  };

  // ---------- one frame: the name and the bar ----------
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

    if (start && dock) {
      // The name rides up with the page until its top meets the bar. From
      // there its top holds and its foot keeps moving with the page, so the
      // text below squeezes it, centred, into the bar; nothing ever slides
      // under it.
      const s = clamp((start.top + start.height - y - dock.top) / start.height, dock.scale, 1);
      const top = s >= 1 ? start.top - y : dock.top;
      const q = (1 - s) / (1 - dock.scale); // 0 in the page, 1 docked
      const mid = lerp(start.left + start.width / 2, dock.left + (start.width * dock.scale) / 2, q);
      const left = mid - (start.width * s) / 2;
      fly.style.transform = `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${s.toFixed(5)})`;
      // hand over to the bar's own name only in the last stretch, once the
      // serif is within a third of its final size
      root.style.setProperty("--docked", clamp((1.33 - s / dock.scale) / 0.33).toFixed(3));
      // the bar's own words step aside while the big name passes over them
      const nameTop = top;
      const nameBottom = top + start.height * s;
      const nameL = left;
      const nameR = left + start.width * s;
      [barSection, barContact].forEach((el) => {
        const r = (el.firstElementChild || el).getBoundingClientRect();
        const clearX = r.right < nameL ? nameL - r.right : r.left > nameR ? r.left - nameR : -1;
        const clearY = nameTop > r.bottom || nameBottom < r.top;
        el.style.opacity = clearY ? "1" : clamp((clearX - 8) / 24).toFixed(3);
      });
    }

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
    tint(fly, ...centre(fly));

    // at the foot of the page the bar steps aside: Contact carries its own
    root.classList.toggle("is-foot", document.getElementById("contact").getBoundingClientRect().top <= bar.offsetHeight);

    // which section is under the bar, and how far through each one you are
    let now = 0;
    sections.forEach((sec, i) => {
      if (sec.getBoundingClientRect().top <= bar.offsetHeight + 2) now = i;
    });
    if (vh + y >= document.documentElement.scrollHeight - 2) now = sections.length - 1;
    if (now !== current) {
      current = now;
      setLabel(sections[now].dataset.section);
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });

  // Type metrics for a text element, from a canvas: where the content
  // area sits in each line, the capitals' height, and the descent.
  const metricsOf = (el) => {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight) || fs * 1.2;
    const ctx = (metricsOf.c ||= document.createElement("canvas").getContext("2d"));
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = ctx.measureText("H");
    const asc = m.fontBoundingBoxAscent ?? fs * 0.92;
    const desc = m.fontBoundingBoxDescent ?? fs * 0.24;
    return { fs, lh, asc, desc, cap: m.actualBoundingBoxAscent, lead: (lh - (asc + desc)) / 2 };
  };

  // The photo spans the paragraph's text exactly: from the top of the first
  // line's capitals to the last line's baseline. Wide screens only; its
  // width follows its height, which changes the paragraph's width, so this
  // settles in a few passes.
  const portrait = document.querySelector(".portrait img");
  const para = document.querySelector(".bio-body > p");
  const sizePortrait = () => {
    if (!portrait || !para) return;
    if (phone.matches) {
      root.style.removeProperty("--portrait-h");
      root.style.removeProperty("--portrait-top");
      return;
    }
    for (let i = 0; i < 4; i++) {
      const t = metricsOf(para);
      const capTop = t.lead + (t.asc - t.cap);
      const baseline = para.offsetHeight - t.lead - t.desc;
      const h = baseline - capTop;
      root.style.setProperty("--portrait-top", `${capTop.toFixed(2)}px`);
      if (Math.abs(parseFloat(root.style.getPropertyValue("--portrait-h")) - h) < 0.5) break;
      root.style.setProperty("--portrait-h", `${h.toFixed(2)}px`);
    }
  };

  // The arrow's foot sits on the links row's underline.
  const arrow = document.querySelector(".arrow");
  const firstLink = document.querySelector(".links a");
  const placeArrow = () => {
    if (!arrow || !firstLink || phone.matches) return;
    const hero = document.querySelector(".hero").getBoundingClientRect();
    const r = firstLink.getBoundingClientRect();
    const t = metricsOf(firstLink);
    const offset = parseFloat(getComputedStyle(firstLink).textUnderlineOffset) || t.fs * 0.2;
    const underline = r.bottom - t.desc + offset + 1; // the line's bottom edge
    arrow.style.setProperty("--arrow-y", `${(underline - hero.top - arrow.offsetHeight).toFixed(1)}px`);
  };

  // The field's colours need no measuring, and the text block can be
  // placed before the fonts arrive: do both straight away, so the first
  // paint is already close. layout() runs once the fonts are in.
  paintField();
  sizePortrait();
  placeOrbB();
  placeArrow();

  // ---------- layout ----------
  const layout = () => {
    paintField();
    fitName();
    placeName();
    measureFly();
    sizePortrait();
    placeOrbB();
    placeArrow();
    update();
  };

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);
  window.addEventListener("resize", () => requestAnimationFrame(layout));
})();
