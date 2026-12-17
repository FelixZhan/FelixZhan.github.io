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

  // The first screen's height as CSS sees it (100svh): on phones this does
  // not change when the browser's toolbar hides, so nothing jumps mid-scroll.
  const ruler = document.createElement("div");
  ruler.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
  document.documentElement.append(ruler);
  const screenHeight = () => ruler.offsetHeight || window.innerHeight;

  const bar = document.querySelector("[data-bar]");
  const barName = bar.querySelector(".bar-name");
  const barSection = bar.querySelector(".bar-section");
  const barContact = bar.querySelector(".bar-contact");
  const name = document.querySelector(".name");
  const nameText = name.querySelector(".name-text");
  const fly = document.querySelector(".fly");
  const flyName = fly.querySelector(".fly-name");
  // Where the name crosses the pale sphere, its letters turn forest: a
  // second copy of the name in forest, cut to the sphere's circle.
  const flyClip = document.createElement("span");
  flyClip.className = "fly-clip";
  const flyOver = flyName.cloneNode(true);
  flyOver.classList.add("fly-over");
  flyClip.append(flyOver);
  fly.append(flyClip);
  const paleOrb = document.querySelector(".orb-b");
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
  // Wide screens: the Contact section's gradient (CONTACT, below), straight
  // down the field, drawn as a smooth curve through its five colours (a
  // stop every 4%) so there is no band where two straight runs meet, and
  // level at the foot, where it becomes the next section's ground.
  const FIELD = {
    wide: {
      angle: 180,
      // prettier-ignore
      base: [["#0f2a1d", 0], ["#113020", 0.04], ["#123524", 0.08], ["#133a27", 0.12], ["#153f2a", 0.16], ["#16452e", 0.2], ["#184a31", 0.24], ["#1a5034", 0.28], ["#1d5738", 0.32], ["#205d3c", 0.36], ["#25653f", 0.4], ["#2d6c42", 0.44], ["#377446", 0.48], ["#427c49", 0.52], ["#4e854d", 0.56], ["#5b8f52", 0.6], ["#689958", 0.64], ["#77a461", 0.68], ["#8ab273", 0.72], ["#a0c18b", 0.76], ["#b5d0a4", 0.8], ["#c8dcba", 0.84], ["#d6e5cb", 0.88], ["#e3eddb", 0.92], ["#edf3e9", 0.96], ["#f1f5ee", 1]],
      fade: [0.98, 1],
    },
    phone: {
      angle: 172,
      base: [["#0a2017", 0], ["#10301f", 0.16], ["#1f5337", 0.3], ["#6f9e5c", 0.44], ["#cfe1c3", 0.58]],
      fade: [0.7, 0.97],
    },
  };
  // The spheres' values are set against the ground, which runs from night
  // at the top to near-white at the foot, so that every edge reads:
  // - the two green spheres on the dark part (top left, right) are lit
  //   from below, as if by the light ground, and never fall to the
  //   ground's own darkness: lighter than it all the way round;
  // - the green sphere on the light part (bottom) is dark, darker than the
  //   ground round its rim, with one pale glow where the dancer reaches
  //   for it;
  // - the pale sphere is the lightest thing on the dark part and shaded
  //   underneath where the ground turns light.
  // Each also casts a soft shadow (site.css), which draws the edge where
  // a sphere and what is behind it happen to match.
  const ORBS = {
    a: { at: [0.32, 0.92], stops: [["#8fbf74", 0], ["#5f9a62", 0.16], ["#33704b", 0.45], ["#205a3c", 0.8], ["#1c5237", 1]] },
    b: { at: [0.3, 0.2], stops: [["#f6faf2", 0], ["#e3eedb", 0.22], ["#c4dcb2", 0.44], ["#8db576", 0.7], ["#4f8050", 1]] },
    c: { at: [0.36, 0.93], stops: [["#7fae69", 0], ["#4a8556", 0.2], ["#2a6645", 0.5], ["#1f5a3c", 1]] },
    // (its light's place is set once the dancer is placed; this is about where)
    d: { at: [0.96, 0.54], stops: [["#b9d9a4", 0], ["#86b46f", 0.07], ["#3f7350", 0.22], ["#1d4a33", 0.5], ["#163d2a", 1]] },
  };
  // phones keep their own top sphere
  const PHONE_ORBS = {
    a: { at: [0.26, 0.74], stops: [["#6f9e5c", 0], ["#3f7350", 0.24], ["#1d4a33", 0.55], ["#11311f", 1]] },
  };
  const orbOf = (key) => (phone.matches && PHONE_ORBS[key]) || ORBS[key];
  // the spheres fade out over this part of the field: on wide screens only
  // below the first screen (the field is 1.3 screens tall), so their edges
  // on it are whole
  const maskSpan = () => (phone.matches ? [0.66, 0.96] : [0.77, 0.97]);
  const orbEls = [...document.querySelectorAll(".orb")];
  const paintField = () => {
    const f = phone.matches ? FIELD.phone : FIELD.wide;
    field.style.background = `linear-gradient(180deg, transparent ${f.fade[0] * 100}%, ${DEW} ${f.fade[1] * 100}%), linear-gradient(${f.angle}deg, ${css(f.base)})`;
    orbEls.forEach((el) => {
      const o = orbOf(el.dataset.orb);
      el.style.background = `radial-gradient(circle at ${o.at[0] * 100}% ${o.at[1] * 100}%, ${css(o.stops)})`;
    });
  };

  // Wide screens: the pale sphere sits at the left, its centre where
  // Felix's sketch has it across the screen, its crown just under the name. The text block sits in the
  // part of it that shows on the first screen, centred, and the sphere
  // grows if the text's farthest corner would come within 22px of its rim.
  const bio = document.querySelector(".bio");
  const heroEl = document.querySelector(".hero");
  const textAndSphere = (nameBottom = 0) => {
    const W = field.clientWidth;
    const vh = screenHeight();
    const pad = parseFloat(getComputedStyle(heroEl).paddingLeft);
    const w = bio.offsetWidth;
    const h = bio.offsetHeight;
    const u = Math.min(W, 1.298 * vh) / 100; // the spheres' size unit (site.css, --u)
    // a clear band of field under the name, so it reads as the hero; on
    // short screens the sphere may rise into that band to hold the text
    // (12px less than a plain 9% of the screen: the sphere sits a touch higher)
    const band = nameBottom + Math.min(110, Math.max(48, 0.09 * vh)) - 12;
    let crown = band;
    const RIM = 22; // the text block's corners stay this far inside the rim
    let r = Math.max(26 * u, w / 2 + 52);
    // Its centre keeps the sketch's place across the screen (257.5 of
    // 863), but its left rim never leaves the page's margin.
    const placeX = (rad) => Math.max(pad + rad, (257.5 / 863) * W);
    let cx = placeX(r);
    let left = 0;
    let top = 0;
    for (let i = 0; i < 8; i++) {
      crown = band;
      cx = placeX(r);
      // centred in the part of the sphere on the first screen, and the
      // links row stays on it
      const shown = (crown + Math.min(vh, crown + 2 * r)) / 2;
      top = Math.max(nameBottom + 40, Math.min(shown - h / 2, vh - 48 - h));
      left = Math.max(pad, cx - w / 2);
      // the text's top corners need this much sphere above them to sit
      // RIM px inside its rim
      const need = r - Math.sqrt(Math.max(0, (r - RIM) ** 2 - (w / 2) ** 2));
      if (top - crown < need) crown = Math.max(nameBottom + 16, top - need);
      const cy = crown + r;
      const far = Math.max(...[left, left + w].flatMap((x) => [top, top + h].map((y) => Math.hypot(x - cx, y - cy))));
      if (far + RIM <= r + 0.5) break;
      r += Math.max(8, far + RIM - r);
    }
    // Then it sits 20px higher, stopping 6px short of the name's foot, and
    // from there 12px lower again (by eye); the text stays in the middle of
    // the part of it that shows.
    const lift = Math.min(20, Math.max(0, crown - (nameBottom + 6))) - 12;
    const mid = (c) => (c + Math.min(vh, c + 2 * r)) / 2;
    top -= mid(crown) - mid(crown - lift);
    crown -= lift;
    // (placeTextAndSphere may ask for a larger sphere, to keep the words
    // clear of its rim)
    if (rimGrow) {
      r += rimGrow;
      cx = placeX(r);
      left = Math.max(pad, cx - w / 2);
    }
    return { left, top, cx, cy: crown + r, r };
  };
  let rimGrow = 0;
  // How close the words and the photo come to the sphere's rim (px; less
  // than 0 if any of them cross it), as they are drawn: the block is
  // nudged up and to the right by eye in site.css, which the fit above
  // does not know about.
  const inkGap = (orb) => {
    const o = orb.getBoundingClientRect();
    const r = o.width / 2;
    const cx = o.left + r;
    const cy = o.top + r;
    let gap = Infinity;
    const range = document.createRange();
    bio.querySelectorAll(".lead, .bio-body > p, .links a, .portrait img").forEach((node) => {
      let rects = [node.getBoundingClientRect()];
      if (node.tagName !== "IMG") {
        range.selectNodeContents(node);
        rects = [...range.getClientRects()];
      }
      rects.forEach((q) => {
        [q.left, q.right].forEach((x) => [q.top, q.bottom].forEach((y) => (gap = Math.min(gap, r - Math.hypot(x - cx, y - cy)))));
      });
    });
    return gap;
  };
  const placeTextAndSphere = () => {
    const el = document.querySelector(".orb-b");
    const nameBottom = name.getBoundingClientRect().bottom - heroEl.getBoundingClientRect().top;
    // The photo is at least a quarter of the sphere's height. A taller
    // photo makes the block, and so the sphere, larger: settle it in a few
    // rounds. On short screens, where that would push the links off the
    // first screen or swell the sphere, the photo takes the largest height
    // that still fits.
    portraitMin = 0;
    rimGrow = 0;
    sizePortrait();
    let fit = textAndSphere(nameBottom);
    // ...and without the sphere swelling far past the screen's height
    const r0 = Math.max(fit.r, 0.62 * screenHeight());
    const fits = (f) => f.top + bio.offsetHeight <= screenHeight() - 47.5 && f.r <= r0 + 0.5;
    for (let i = 0; i < 4 && portrait; i++) {
      const have = portrait.offsetHeight;
      const want = fit.r / 2;
      if (have >= want - 0.5) break;
      portraitMin = Math.ceil(want);
      sizePortrait();
      const next = textAndSphere(nameBottom);
      if (fits(next)) {
        fit = next;
        continue;
      }
      let lo = have;
      let hi = want;
      for (let k = 0; k < 7; k++) {
        portraitMin = (lo + hi) / 2;
        sizePortrait();
        const f = textAndSphere(nameBottom);
        if (fits(f)) lo = portraitMin;
        else hi = portraitMin;
      }
      portraitMin = Math.floor(lo);
      sizePortrait();
      fit = textAndSphere(nameBottom);
      break;
    }
    const apply = ({ left, top, cx, cy, r }) => {
      bio.style.setProperty("--bio-x", `${left.toFixed(1)}px`);
      bio.style.setProperty("--bio-y", `${top.toFixed(1)}px`);
      bio.style.translate = "none"; // placed by its top now (see site.css)
      el.style.width = `${2 * r}px`;
      el.style.left = `${cx - r}px`;
      el.style.top = `${cy - r}px`;
    };
    apply(fit);
    // the words and the photo stay at least 12px inside the rim: if they
    // come closer, the sphere grows a little, a few rounds at most
    for (let i = 0; i < 8; i++) {
      const gap = inkGap(el);
      if (gap >= 12) break;
      rimGrow += Math.max(4, (12 - gap) * 1.5);
      apply(textAndSphere(nameBottom));
    }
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

  // The name sits at the top of the page: its letters as far from the
  // top edge as from the sides. The header only arrives once you scroll.
  const placeName = () => {
    const pad = parseFloat(getComputedStyle(heroEl).paddingLeft);
    // never above the docked name's place in the bar, or it would start
    // the squeeze before you scroll
    root.style.setProperty("--name-top", `${(Math.max(pad, 28) + 12).toFixed(1)}px`);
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
    const MASK = maskSpan();
    const mask = 1 - clamp((fy / H - MASK[0]) / (MASK[1] - MASK[0]));
    orbEls.forEach((el) => {
      if (getComputedStyle(el).display === "none") return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + window.scrollY + r.height / 2;
      if (Math.hypot(x - cx, y - cy) > r.width / 2) return;
      const o = orbOf(el.dataset.orb);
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
  // The name is set a twentieth smaller than the size that would fill the
  // page from margin to margin. Its box keeps the full size's height, so
  // nothing under it moves: the smaller letters stand on the same baseline,
  // centred between the margins.
  const NAME_SCALE = 0.95;
  const fitName = () => {
    ink = metrics(name);
    const full = (100 * name.clientWidth) / ink.width;
    size = full * NAME_SCALE;
    root.style.setProperty("--name-size", `${size.toFixed(2)}px`);
    name.style.height = `${((ink.up * full) / 100).toFixed(2)}px`;
    const inset = ((1 - NAME_SCALE) * name.clientWidth) / 2;
    const sink = ((1 - NAME_SCALE) * ink.up * full) / 100;
    [nameText, flyName, flyOver].forEach((el) => {
      el.style.marginLeft = `${((ink.left * size) / 100 + inset).toFixed(2)}px`;
      el.style.marginTop = `${(sink - (ink.drop * size) / 100).toFixed(2)}px`;
    });
  };

  // The opening: the name rises word by word, then the rest fades in
  // (site.css, .intro-go). Afterwards its rules are no longer needed.
  const introGo = () => {
    if (root.classList.contains("intro-go")) return;
    root.classList.add("intro-go");
    setTimeout(() => root.classList.remove("is-intro"), 2600);
  };
  window.fzIntroGo = introGo;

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
    // the flying copy is as tall as the letters, so the opening can cut it
    // off at the baseline
    fly.style.height = `${start.height.toFixed(2)}px`;
    fly.style.setProperty("--rise", `${(start.height * 1.06).toFixed(1)}px`);
    if (!root.classList.contains("has-fly")) {
      // no opening when the page comes back scrolled part-way down
      if (window.scrollY > 4) root.classList.remove("is-intro", "is-loading");
      root.classList.add("has-fly");
      // on a first visit the keypoint intro starts the opening as the
      // dancer lands (dancer.js); otherwise it starts now
      if (!root.classList.contains("is-loading")) introGo();
    }
  };

  // ---------- one frame: the name and the bar ----------
  const researchEl = document.getElementById("research");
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
      // The name stays as it is and simply scrolls away with the page; the
      // header, with its own small name, comes in over Research.
      const s = 1;
      const top = start.top - y;
      const left = start.left;
      fly.style.transform = `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${s.toFixed(5)})`;
      // the pale sphere's circle, in the flying name's own coordinates
      const o = paleOrb.getBoundingClientRect();
      const r = o.width / 2;
      flyClip.style.clipPath = `circle(${(r / s).toFixed(1)}px at ${((o.left + r - left) / s).toFixed(1)}px ${((o.top + r - top) / s).toFixed(1)}px)`;
      // the header's own name is always there when the header is
      root.style.setProperty("--docked", "1");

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

    // No header bar (rule, frost, Contact) over the landing page: it fades
    // in as Research interests comes up, and is fully there by the time the
    // section reaches it.
    const researchTop = researchEl.getBoundingClientRect().top;
    const on = smooth(clamp(1 - (researchTop - bar.offsetHeight) / (0.35 * vh)));
    root.style.setProperty("--bar-on", on.toFixed(3)); // the bar, and the name's hand-over to it
    bar.classList.toggle("is-on", on > 0.5);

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
  // line's capitals to the last line's baseline. Wide screens only. Its
  // width follows its height, which changes the paragraph's width, so this
  // settles in a few passes. In a narrow text block a full-width photo
  // would squeeze the paragraph ever taller, so its width stops at 36% of
  // the block and the photo is cropped at the sides instead.
  const portrait = document.querySelector(".portrait img");
  const para = document.querySelector(".bio-body > p");
  let portraitMin = 0; // set from the sphere's size (placeTextAndSphere)
  const linksRow = document.querySelector(".bio .links");
  const firstLink = linksRow && linksRow.querySelector("a");
  // the links' underline (its bottom edge), from the top of the bio's body
  const underlineOf = () => {
    const body = para.parentElement.getBoundingClientRect();
    const r = firstLink.getBoundingClientRect();
    const t = metricsOf(firstLink);
    const offset = parseFloat(getComputedStyle(firstLink).textUnderlineOffset) || t.fs * 0.2;
    return r.bottom - t.desc + offset + 1 - body.top;
  };
  // Wide screens: the photo runs from the top of the paragraph's capitals
  // down to the links' underline, beside the paragraph and the links. If it
  // has to be taller (a quarter of the sphere), the links move down with
  // its foot.
  const sizePortrait = () => {
    if (!portrait || !para) return;
    if (phone.matches) {
      root.style.removeProperty("--portrait-h");
      root.style.removeProperty("--portrait-top");
      root.style.removeProperty("--links-gap");
      return;
    }
    root.style.setProperty("--portrait-max", `${(bio.offsetWidth * 0.42).toFixed(1)}px`);
    const t = metricsOf(para);
    // the top of the paragraph's tallest letters (f, d, b, the apostrophe:
    // they stand a little above the capitals), not the capitals' top
    const cs = getComputedStyle(para);
    metricsOf.c.font = `${cs.fontWeight} ${t.fs}px ${cs.fontFamily}`;
    const ink = metricsOf.c.measureText(para.textContent.replace(/\s+/g, " ").trim()).actualBoundingBoxAscent || t.cap;
    const capTop = t.lead + (t.asc - Math.max(ink, t.cap));
    root.style.setProperty("--portrait-top", `${capTop.toFixed(2)}px`);
    // the photo's own width narrows the text, so settle in a few rounds
    for (let i = 0; i < 6; i++) {
      root.style.setProperty("--links-gap", "12px");
      let h = underlineOf() - capTop;
      let gap = 12;
      if (h < portraitMin) {
        gap += portraitMin - h;
        h = portraitMin;
      }
      root.style.setProperty("--links-gap", `${gap.toFixed(2)}px`);
      const prev = parseFloat(portrait.dataset.h || "0");
      root.style.setProperty("--portrait-h", `${h.toFixed(2)}px`);
      portrait.dataset.h = h.toFixed(2);
      if (Math.abs(prev - h) < 0.5) break;
    }
  };

  // The arrow sits in the first screen's bottom-left corner (site.css);
  // only its ink is worked out here.
  const arrow = document.querySelector(".arrow");
  const placeArrow = () => {
    if (!arrow || phone.matches) return;
    // pale over the field, forest over the pale sphere
    requestAnimationFrame(() => tint(arrow, ...centre(arrow)));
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
    sizePortrait();
    placeName();
    measureFly();
    placeOrbB();
    placeArrow();
    update();
  };

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);
  window.addEventListener("resize", () => requestAnimationFrame(layout));
  // the dancer is placed by dancer.js, on the open field: once it is, start
  // the bottom sphere's light where it reaches for that sphere
  const dancerEl = document.querySelector(".hero-dancer");
  const lowOrb = document.querySelector(".orb-d");
  window.addEventListener("fz:dancer", (e) => {
    if (!dancerEl || !dancerEl.offsetWidth) return;
    // The bottom sphere's light starts where the dancer touches it: the
    // point on its rim nearest the dancer's nearest keypoint.
    const pts = (e.detail && e.detail.points) || [];
    const o = lowOrb.getBoundingClientRect();
    if (pts.length && o.width) {
      const r = o.width / 2;
      const cx = o.left + r;
      const cy = o.top + r;
      const [px, py] = pts.reduce((a, b) => (Math.hypot(b[0] - cx, b[1] - cy) < Math.hypot(a[0] - cx, a[1] - cy) ? b : a));
      const d = Math.hypot(px - cx, py - cy) || 1;
      ORBS.d.at = [0.5 + (0.5 * (px - cx)) / d, 0.5 + (0.5 * (py - cy)) / d];
      paintField();
    }
  });
})();
