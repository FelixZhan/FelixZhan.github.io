// Felix Zhan: the dancer. Fourteen keypoints, as a pose model marks them,
// in four places:
// 1. First visit of a session: the keypoints appear one by one on the night
//    ground, the bones join them, and the figure flies into its sphere on
//    the first screen. The name then rises (main.js, fzIntroGo).
// 2. On the first screen, in the dark sphere at the bottom right (wide
//    screens). A click changes its pose.
// 3. Beside RESEARCH INTERESTS, smaller: once the first dancer is out of
//    sight it appears in that dancer's pose and steps into the next one.
// 4. In the card under Dance: once the second dancer is out of sight it
//    dances in; pointing at a piece gives it that piece's pose.
// Only one is ever showing: when an earlier one comes back into sight, the
// later ones step out, and dance in again next time.
(() => {
  window.fzDancerStarted = true;
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wide = window.matchMedia("(min-width: 901px)");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Coordinates sit in a 100 x 150 box: head, neck, then shoulders,
  // elbows, wrists, hips, knees and ankles (left before right).
  const POSES = [
    {
      name: "Arabesque",
      pts: [[28.3, 28.4], [33, 45], [41, 47], [25, 43], [56, 43], [12, 33], [71, 39], [3, 22], [49, 81], [38, 82], [71, 71], [39, 109], [93, 59], [40, 137]],
    },
    {
      name: "Passé",
      pts: [[51, 24.8], [51, 40.5], [60, 41], [42, 40], [67, 24], [31, 53], [73, 8], [40, 68], [57, 80], [45, 80], [58, 108], [30, 98], [58, 136], [55, 106]],
    },
    {
      name: "Fifth position, arms up",
      pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [65, 23], [35, 23], [54, 9], [46, 9], [56, 80], [44, 80], [54, 108], [46, 108], [52, 136], [48, 136]],
    },
    {
      name: "First position",
      pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [64, 58], [36, 58], [56, 72], [44, 72], [56, 80], [44, 80], [57, 108], [43, 108], [55, 136], [45, 136]],
    },
    {
      name: "Second position, arms open",
      pts: [[50, 23.8], [50, 40], [59, 40], [41, 40], [74, 43], [26, 43], [89, 41], [11, 41], [56, 80], [44, 80], [62, 108], [38, 108], [67, 136], [33, 136]],
    },
  ];
  // The legs are a twentieth shorter than drawn above: each thigh and shin
  // is shortened from the hip down, then the whole figure is set down
  // again so its lowest foot stays where it was (on the floor).
  const LEGS = [[8, 10, 12], [9, 11, 13]]; // hip, knee, ankle
  POSES.forEach((pose) => {
    const p = pose.pts;
    const low = Math.max(...p.map((q) => q[1]));
    LEGS.forEach(([hip, knee, ankle]) => {
      const shin = [p[ankle][0] - p[knee][0], p[ankle][1] - p[knee][1]];
      p[knee] = [p[hip][0] + 0.95 * (p[knee][0] - p[hip][0]), p[hip][1] + 0.95 * (p[knee][1] - p[hip][1])];
      p[ankle] = [p[knee][0] + 0.95 * shin[0], p[knee][1] + 0.95 * shin[1]];
    });
    const drop = low - Math.max(...p.map((q) => q[1]));
    p.forEach((q) => (q[1] += drop));
  });
  const N = POSES.length;
  const EDGES = [[12, 10], [10, 8], [13, 11], [11, 9], [8, 9], [2, 8], [3, 9], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [0, 1]];
  const NS = "http://www.w3.org/2000/svg";
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const copy = (pts) => pts.map((p) => p.slice());

  // ---------- one figure ----------
  const build = (svg) => {
    svg.setAttribute("viewBox", "0 0 100 150");
    EDGES.forEach(() => {
      const line = document.createElementNS(NS, "line");
      line.setAttribute("vector-effect", "non-scaling-stroke");
      svg.append(line);
    });
    const head = document.createElementNS(NS, "circle");
    head.setAttribute("class", "head");
    head.setAttribute("r", "6.5");
    head.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(head);
    for (let i = 0; i < 14; i++) {
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("class", "joint");
      dot.setAttribute("r", "2.2");
      svg.append(dot);
    }
  };
  const render = (svg, pts) => {
    const lines = svg.querySelectorAll("line");
    EDGES.forEach(([a, b], i) => {
      lines[i].setAttribute("x1", pts[a][0].toFixed(2));
      lines[i].setAttribute("y1", pts[a][1].toFixed(2));
      lines[i].setAttribute("x2", pts[b][0].toFixed(2));
      lines[i].setAttribute("y2", pts[b][1].toFixed(2));
    });
    svg.querySelectorAll(".joint").forEach((dot, i) => {
      dot.setAttribute("cx", pts[i][0].toFixed(2));
      dot.setAttribute("cy", pts[i][1].toFixed(2));
    });
    const head = svg.querySelector(".head");
    head.setAttribute("cx", pts[0][0].toFixed(2));
    head.setAttribute("cy", pts[0][1].toFixed(2));
  };
  // Bones and joints keep a steady size on screen, whatever the figure's
  // size: thin bones, small round joints.
  const sizeParts = (svg) => {
    const h = svg.getBoundingClientRect().height;
    if (!h) return;
    const k = h / 150;
    const joint = Math.max(2.1, Math.min(5, h / 72));
    svg.querySelectorAll(".joint").forEach((dot) => dot.setAttribute("r", (joint / k).toFixed(2)));
    const bone = Math.max(1.25, Math.min(2.6, h / 150));
    svg.style.setProperty("--bone", `${bone.toFixed(2)}px`);
    // the floor, if it has one: just under the ankle dots (y 137)
    const floor = svg.querySelector(".floor");
    if (floor) {
      const y = (137 + (joint + 1 + bone * 0.8) / k).toFixed(2);
      floor.setAttribute("y1", y);
      floor.setAttribute("y2", y);
    }
  };
  // A short bar for a figure to stand on. It comes after the bones, so
  // render() (which takes the first fourteen lines) leaves it alone.
  const addFloor = (svg) => {
    const floor = document.createElementNS(NS, "line");
    floor.setAttribute("class", "floor");
    floor.setAttribute("vector-effect", "non-scaling-stroke");
    floor.setAttribute("x1", "12");
    floor.setAttribute("x2", "88");
    floor.setAttribute("y1", "141");
    floor.setAttribute("y2", "141");
    svg.append(floor);
  };

  const dancer = (svg, index) => {
    build(svg);
    let pts = copy(POSES[index].pts);
    let frame = 0;
    let settle = null;
    render(svg, pts);
    const d = {
      svg,
      index,
      set(i) {
        cancelAnimationFrame(frame);
        settle?.();
        d.index = i;
        pts = copy(POSES[i].pts);
        render(svg, pts);
      },
      // glide to pose i; the promise settles when it lands or is cut short
      to(i, ms = 460) {
        cancelAnimationFrame(frame);
        settle?.();
        d.index = i;
        if (reduce.matches || ms === 0) {
          d.set(i);
          return Promise.resolve();
        }
        const from = copy(pts);
        const target = POSES[i].pts;
        const t0 = performance.now();
        return new Promise((resolve) => {
          settle = () => {
            settle = null;
            resolve();
          };
          const step = (now) => {
            const t = Math.min(1, (now - t0) / ms);
            const e = ease(t);
            pts = from.map((p, n) => [p[0] + (target[n][0] - p[0]) * e, p[1] + (target[n][1] - p[1]) * e]);
            render(svg, pts);
            if (t < 1) frame = requestAnimationFrame(step);
            else settle?.();
          };
          frame = requestAnimationFrame(step);
        });
      },
    };
    return d;
  };

  // ---------- the first screen ----------
  const heroBtn = document.querySelector(".hero-dancer");
  const heroEl = document.querySelector(".hero");
  if (!heroBtn || !heroEl) return;
  const hero = dancer(heroBtn.querySelector("svg"), 0);
  addFloor(hero.svg);
  heroBtn.addEventListener("click", () => hero.to((hero.index + 1) % N));

  // In the first screen's bottom-right corner, as wide as
  // min(9.4vw, 14.9vh, 134px), centred where it always stood (a 13vw-wide
  // figure against the page's right margin), its feet a little below the
  // tip of the down arrow at the bottom-left.
  const arrowEl = document.querySelector(".arrow");
  let arrowLift = 0; // how far the arrow is raised from its place in site.css
  const placeHero = () => {
    if (!wide.matches) return;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const w0 = Math.min(vw * 0.13, vh * 0.206, 185);
    const w = w0 * 0.85 * 0.85;
    const h = w * 1.5;
    const box = heroEl.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(heroEl).paddingRight);
    // the arrow's tip is at y 50 of its 52-unit box (where site.css alone
    // puts it: without the lift given to it below)
    let tip = vh - pad - 2;
    if (arrowEl && arrowEl.offsetHeight) {
      const a = arrowEl.getBoundingClientRect();
      tip = a.top + arrowLift - box.top + (a.height * 50) / 52;
    }
    // the ankles sit at y 136–137 of the figure's 150; the joint dots reach a
    // little lower, so line those up with the tip
    const joint = Math.max(2.1, Math.min(5, h / 72));
    const feet = (h * 137) / 150 + joint;
    // lower than the arrow's tip, but the feet stay 6px inside the screen
    const drop = Math.max(0, Math.min(pad * 0.6, 18, vh - 6 - tip));
    // nudged 16px right and 20px up from there, by eye
    heroBtn.style.setProperty("--dancer-x", `${(box.width - pad - w0 / 2 - w / 2 + 16).toFixed(1)}px`);
    heroBtn.style.setProperty("--dancer-y", `${(tip - feet + drop - 20).toFixed(1)}px`);
    heroBtn.style.setProperty("--dancer-w", `${w.toFixed(1)}px`);
    // The arrow stands on the dancer's floor: the very point of its head
    // (its 1.25px stroke comes to a point 0.88px below the path's end) is
    // level with the floor bar's lower edge, to the fraction of a pixel.
    if (arrowEl && arrowEl.offsetHeight) {
      const bone = Math.max(1.25, Math.min(2.6, h / 150));
      const floorEdge = tip - feet + drop - 20 + feet + 1 + bone * 0.8 + bone * 0.8;
      arrowLift = tip + 0.88 - floorEdge;
      arrowEl.style.translate = `0 ${(-arrowLift).toFixed(2)}px`;
    }
    // it stands on the open field, clear of the spheres; main.js starts the
    // bottom sphere's light where the dancer reaches for it (the keypoints
    // of its opening pose, in viewport coordinates)
    requestAnimationFrame(() => {
      const b = hero.svg.getBoundingClientRect();
      const points = POSES[0].pts.map(([x, y]) => [b.left + (x / 100) * b.width, b.top + (y / 150) * b.height]);
      window.dispatchEvent(new CustomEvent("fz:dancer", { detail: { points } }));
    });
  };

  // ---------- the dancers further down ----------
  const secEl = document.querySelector(".sec-dancer");
  const cardEl = document.querySelector(".dance-card");
  const stages = [{ el: heroBtn, d: hero, here: true }];
  if (secEl) stages.push({ el: secEl, d: dancer(secEl.querySelector("svg"), 1), here: false });
  if (cardEl) stages.push({ el: cardEl, d: dancer(cardEl.querySelector("svg"), 2), here: false });
  const card = cardEl ? stages[stages.length - 1] : null;
  let wanted = null; // the pose of the dance piece pointed at, if any

  const sizeAll = () => stages.forEach((s) => sizeParts(s.d.svg));

  // It arrives in the previous dancer's pose and makes one move: to the
  // pose after it (or, in the card, the piece pointed at).
  const arrive = async (s, from) => {
    s.here = true;
    const token = (s.token = (s.token || 0) + 1);
    const start = from.index;
    const end = s === card && wanted !== null ? wanted : (start + 1) % N;
    s.d.set(start);
    s.el.classList.add("is-here");
    if (reduce.matches) {
      s.d.set(end);
      return;
    }
    await wait(240);
    if (s.token !== token) return;
    s.d.to(s === card && wanted !== null ? wanted : end, 560);
  };
  const leave = (s) => {
    s.here = false;
    s.token = (s.token || 0) + 1;
    s.el.classList.remove("is-here");
  };

  const seen = new Map(stages.map((s) => [s.el, false]));
  const check = () => {
    if (!wide.matches) return;
    for (let i = 1; i < stages.length; i++) {
      const s = stages[i];
      const prev = stages[i - 1];
      const prevShowing = seen.get(prev.el) && prev.here;
      if (!s.here && !prevShowing && seen.get(s.el) && prev.here) arrive(s, prev.d);
      else if (s.here && prevShowing) leave(s);
    }
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target, e.isIntersecting));
      check();
    });
    stages.forEach((s) => io.observe(s.el));
  }
  if (secEl) secEl.addEventListener("click", () => stages[1].here && stages[1].d.to((stages[1].d.index + 1) % N));

  // pointing at a dance piece gives the card's dancer its pose
  document.querySelectorAll(".dance li[data-pose]").forEach((li) => {
    const go = () => {
      wanted = Number(li.dataset.pose);
      if (card && card.here) {
        card.token = (card.token || 0) + 1; // cut its entrance short
        card.d.to(wanted);
      }
    };
    li.addEventListener("pointerenter", go);
    li.addEventListener("focusin", go);
  });

  const layout = () => {
    placeHero();
    sizeAll();
  };
  layout();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(layout));
  window.addEventListener("resize", () => requestAnimationFrame(layout));
  wide.addEventListener("change", layout);

  // ---------- the first-visit intro ----------
  const loader = document.querySelector(".loader");
  const opening = () => window.fzIntroGo?.();
  if (!loader || !root.classList.contains("is-loading")) {
    root.classList.remove("is-loading");
    loader?.remove();
    return;
  }

  const lsvg = loader.querySelector("svg");
  build(lsvg);
  addFloor(lsvg); // the intro's figure brings its floor along
  render(lsvg, POSES[0].pts);
  requestAnimationFrame(() => sizeParts(lsvg));
  const dots = [...lsvg.querySelectorAll(".joint")];
  let skipped = false;
  const skip = () => (skipped = true);
  window.addEventListener("pointerdown", skip, { once: true });
  window.addEventListener("keydown", skip, { once: true });
  window.addEventListener("wheel", skip, { once: true, passive: true });
  window.addEventListener("touchstart", skip, { once: true, passive: true });
  const step = (ms) => wait(skipped ? 0 : ms);

  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
  });
  const fontsLoaded = document.fonts ? document.fonts.ready : Promise.resolve();
  // the last three keypoints wait for the page (1.6s at most)
  const ready = Promise.race([Promise.all([pageLoaded, fontsLoaded]), wait(1600)]);

  const done = () => {
    root.classList.remove("is-loading");
    loader.remove();
    try {
      sessionStorage.setItem("fz-intro", "1");
    } catch (e) {}
    check();
  };

  // The figure flies into the first screen's dancer, which then takes over;
  // on phones (no dancer there) the ground just lifts away.
  const fly = async () => {
    layout();
    const box = heroBtn.querySelector("svg").getBoundingClientRect();
    const from = lsvg.getBoundingClientRect();
    const inView = wide.matches && box.width > 0 && box.top >= 0 && box.bottom <= window.innerHeight;
    opening();
    if (skipped || !inView || !lsvg.animate) {
      if (loader.animate) {
        await loader.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: skipped ? 150 : 420,
          easing: "ease-out",
          fill: "forwards",
        }).finished;
      }
      return;
    }
    // on the way, it takes the ink of the dancer it lands on (all pale)
    const ink = getComputedStyle(heroBtn);
    lsvg.style.setProperty("--bone-c", ink.getPropertyValue("--bone-c"));
    lsvg.style.setProperty("--joint-c", ink.getPropertyValue("--joint-c"));
    lsvg.style.transformOrigin = "0 0";
    const travel = lsvg.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${box.left - from.left}px, ${box.top - from.top}px) scale(${box.width / from.width})`,
        },
      ],
      { duration: 760, easing: "cubic-bezier(0.2, 0.7, 0.1, 1)", fill: "forwards" },
    );
    const reveal = loader.animate([{ backgroundColor: "rgb(10 32 23 / 1)" }, { backgroundColor: "rgb(10 32 23 / 0)" }], {
      duration: 560,
      delay: 90,
      easing: "ease-out",
      fill: "forwards",
    });
    await Promise.all([travel.finished, reveal.finished]);
  };

  (async () => {
    for (let i = 0; i < dots.length; i++) {
      if (i === dots.length - 3) await ready;
      if (skipped) break;
      dots[i].classList.add("on");
      await step(45);
    }
    if (!skipped) {
      lsvg.classList.add("drawn");
      // hold on the finished figure before it flies into its sphere
      await step(1000);
    }
    await fly();
    done();
  })();
})();
