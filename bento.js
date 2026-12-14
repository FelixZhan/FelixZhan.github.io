// Felix Zhan: bento homepage
// 1. Keypoint intro: dots appear as the page loads, join into a dancer,
//    and the dancer flies into the human-AI interaction card.
// 2. The name rises out of its masks as the page is revealed.
// 3. The intro's last words take turns on a small card stack, one area
//    at a time. Clicking the word unfolds all three, one per line; choosing
//    one folds them back and swaps that card into the tall slot. Clicking
//    elsewhere just folds them back. Either way the word rests for 2s, then
//    the words take turns again.
// 4. Tap the dancer to change its pose.
// 5. Paper and LinkedIn links show a preview card on hover.

(() => {
  window.fzIntroStarted = true;

  // COCO keypoint order: nose, eyes (L, R), ears (L, R), shoulders, elbows,
  // wrists, hips, knees, ankles. Coordinates sit in a 100 x 150 viewBox.
  // Fourteen keypoints: head, neck, then shoulders, elbows, wrists, hips,
  // knees and ankles (left before right), as a pose model would mark them.
  const POSES = [
    {
      name: "Arabesque",
      pts: [
        [28.3, 28.4],
        [33, 45],
        [41, 47],
        [25, 43],
        [56, 43],
        [12, 33],
        [71, 39],
        [3, 22],
        [49, 81],
        [38, 82],
        [71, 71],
        [39, 109],
        [93, 59],
        [40, 137],
      ],
    },
    {
      name: "Passé",
      pts: [
        [51, 24.8],
        [51, 40.5],
        [60, 41],
        [42, 40],
        [67, 24],
        [31, 53],
        [73, 8],
        [40, 68],
        [57, 80],
        [45, 80],
        [58, 108],
        [30, 98],
        [58, 136],
        [55, 106],
      ],
    },
    {
      name: "Fifth position, arms up",
      pts: [
        [50, 23.8],
        [50, 40],
        [59, 40],
        [41, 40],
        [65, 23],
        [35, 23],
        [54, 9],
        [46, 9],
        [56, 80],
        [44, 80],
        [54, 108],
        [46, 108],
        [52, 136],
        [48, 136],
      ],
    },
    {
      name: "First position",
      pts: [
        [50, 23.8],
        [50, 40],
        [59, 40],
        [41, 40],
        [64, 58],
        [36, 58],
        [56, 72],
        [44, 72],
        [56, 80],
        [44, 80],
        [57, 108],
        [43, 108],
        [55, 136],
        [45, 136],
      ],
    },
  ];

  const EDGES = [
    [12, 10],
    [10, 8],
    [13, 11],
    [11, 9],
    [8, 9],
    [2, 8],
    [3, 9],
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 5],
    [4, 6],
    [5, 7],
    [0, 1],
  ];

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const RISE = "cubic-bezier(0.16, 1, 0.3, 1)";
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // ---------- dancer ----------

  const poseButton = document.querySelector(".figure-btn");
  const cardFigure = poseButton ? poseButton.querySelector(".figure") : null;
  const poseName = document.querySelector(".pose-name");

  const render = (svg, pts) => {
    const lines = svg.querySelectorAll("line");
    const dots = svg.querySelectorAll("circle:not(.head)");
    const head = svg.querySelector(".head");
    EDGES.forEach(([a, b], i) => {
      lines[i].setAttribute("x1", pts[a][0].toFixed(2));
      lines[i].setAttribute("y1", pts[a][1].toFixed(2));
      lines[i].setAttribute("x2", pts[b][0].toFixed(2));
      lines[i].setAttribute("y2", pts[b][1].toFixed(2));
    });
    dots.forEach((dot, i) => {
      dot.setAttribute("cx", pts[i][0].toFixed(2));
      dot.setAttribute("cy", pts[i][1].toFixed(2));
    });
    // the head outline rides on the head keypoint
    if (head) {
      head.setAttribute("cx", pts[0][0].toFixed(2));
      head.setAttribute("cy", pts[0][1].toFixed(2));
    }
  };

  if (poseButton && cardFigure) {
    let index = 0;
    let current = POSES[0].pts.map((p) => p.slice());
    let frame = 0;
    const ease = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    poseButton.addEventListener("click", () => {
      index = (index + 1) % POSES.length;
      const next = POSES[index];
      poseName.textContent = next.name;
      poseButton.setAttribute(
        "aria-label",
        `Change the dancer's pose. Now: ${next.name}`,
      );
      cancelAnimationFrame(frame);

      if (reduceMotion.matches) {
        current = next.pts.map((p) => p.slice());
        render(cardFigure, current);
        return;
      }

      const from = current.map((p) => p.slice());
      const start = performance.now();
      const duration = 460;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const e = ease(t);
        current = from.map((p, i) => [
          p[0] + (next.pts[i][0] - p[0]) * e,
          p[1] + (next.pts[i][1] - p[1]) * e,
        ]);
        render(cardFigure, current);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
  }

  // ---------- research cards: swap into the tall slot ----------

  const cards = {};
  document.querySelectorAll(".area").forEach((card) => {
    cards[card.querySelector(".area-toggle").dataset.area] = card;
  });

  // ---------- phones: eased scrolling ----------

  const phone = window.matchMedia("(max-width: 700px)");

  // a long, gentle start, a quick middle and a long, gentle landing
  // (quintic ease-in-out, so both ends are clearly slow)
  const glideEase = (t) =>
    t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2;
  let glideFrame = 0;
  const stopGlide = () => cancelAnimationFrame(glideFrame);
  const glideTo = (y) => {
    stopGlide();
    const start = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const end = Math.max(0, Math.min(max, y));
    const dist = end - start;
    if (reduceMotion.matches || Math.abs(dist) < 2) {
      window.scrollTo(0, end);
      return;
    }
    const duration = Math.min(1600, Math.max(800, 600 + Math.abs(dist) * 0.4));
    const t0 = performance.now();
    // a finger or wheel on the page takes over at once
    window.addEventListener("touchstart", stopGlide, { once: true, passive: true });
    window.addEventListener("wheel", stopGlide, { once: true, passive: true });
    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, start + dist * glideEase(t));
      if (t < 1) glideFrame = requestAnimationFrame(step);
    };
    glideFrame = requestAnimationFrame(step);
  };
  const glideToEl = (el) =>
    glideTo(el.getBoundingClientRect().top + window.scrollY - 12);

  // ---------- phones: research cards as a swipeable row ----------

  const deck = document.querySelector(".col-right");
  const deckCards = deck ? [...deck.querySelectorAll(".area")] : [];
  const deckDots = document.createElement("div");
  deckDots.className = "deck-dots";
  deckCards.forEach((card, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "deck-dot";
    const name = card.querySelector(".area-toggle").textContent.trim();
    dot.setAttribute("aria-label", `Show ${name}`);
    dot.addEventListener("click", () => showCard(i));
    deckDots.append(dot);
  });
  if (deck && deckCards.length > 1) deck.after(deckDots);

  // where the row must scroll to put a card in the centre
  const centreLeft = (card) =>
    card.offsetLeft - (deck.clientWidth - card.offsetWidth) / 2;
  let deckTarget = -1;
  function showCard(i) {
    if (!deck || !deckCards[i]) return;
    const goal = centreLeft(deckCards[i]);
    // only mark a glide if the row actually has somewhere to go
    if (Math.abs(deck.scrollLeft - goal) > 2) {
      deckTarget = i;
      clearTimeout(showCard.t);
      showCard.t = setTimeout(() => (deckTarget = -1), 1200);
    }
    deck.scrollTo({
      left: goal,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  }
  let centred = 0;
  const markDeck = () => {
    if (!deck) return;
    if (!phone.matches) {
      deckCards.forEach((card) => (card.style.transform = ""));
      return;
    }
    const mid = deck.scrollLeft + deck.clientWidth / 2;
    let best = 0;
    let bestD = Infinity;
    deckCards.forEach((card, i) => {
      const d = card.offsetLeft + card.offsetWidth / 2 - mid;
      // full size in the centre, easing down to 92% one card away
      const away = Math.min(1, Math.abs(d) / card.offsetWidth);
      card.style.transform = reduceMotion.matches
        ? ""
        : `scale(${(1 - 0.08 * away).toFixed(4)})`;
      if (Math.abs(d) < bestD) {
        bestD = Math.abs(d);
        best = i;
      }
    });
    [...deckDots.children].forEach((dot, i) => {
      dot.classList.toggle("is-on", i === best);
      dot.setAttribute("aria-current", String(i === best));
    });
    // a glide we started passes other cards on its way; ignore them
    if (deckTarget !== -1) {
      if (best === deckTarget) deckTarget = -1;
      else return;
    }
    // an open card closes once another card has taken the centre
    if (best !== centred) {
      centred = best;
      const open = deckCards.find((c) => c.classList.contains("m-open"));
      if (open && open !== deckCards[best]) setPhoneOpen(null);
    }
  };
  let deckFrame = 0;
  window.addEventListener("resize", () => markDeck());
  // a finger on the row means the visitor is steering, not our glide
  if (deck)
    deck.addEventListener("touchstart", () => (deckTarget = -1), {
      passive: true,
    });
  if (deck)
    deck.addEventListener(
      "scroll",
      () => {
        if (!deckFrame)
          deckFrame = requestAnimationFrame(() => {
            deckFrame = 0;
            markDeck();
          });
      },
      { passive: true },
    );

  // On a phone every card starts short; its + opens it in place, one at a time.
  // the + / − marker turns a quarter as it changes (every screen size)
  const turnMarker = (card) => {
    card.classList.remove("is-turning");
    void card.offsetWidth;
    card.classList.add("is-turning");
    clearTimeout(card.turnT);
    card.turnT = setTimeout(() => card.classList.remove("is-turning"), 400);
  };

  // On a phone every card starts short; its + opens it in place, one at a
  // time. Opening and closing glide the card's height and fade the new text
  // in, so the change feels like the card unfolding rather than jumping.
  const UNFOLD = "cubic-bezier(0.22, 1, 0.36, 1)";
  // Cross-fade a card's text as it opens or closes. Text that disappears
  // leaves a still copy in place that fades out quickly; text that appears
  // fades in just after, so the two never sit on top of each other. Text in
  // both states (the project list) stays put. Copies are inert and hidden
  // from screen readers.
  const shownText = (card) =>
    [...card.children].filter(
      (el) =>
        !el.matches("h2") &&
        !el.classList.contains("card-ghost") &&
        el.offsetParent !== null,
    );
  const snapText = (card) => {
    const els = shownText(card);
    const copies = new Map(
      els.map((el) => {
        const g = el.cloneNode(true);
        // the copy must stay visible whatever state the card switches to
        g.classList.remove("short-only", "feature-only");
        g.classList.add("card-ghost");
        g.style.display = getComputedStyle(el).display;
        g.removeAttribute("id");
        g.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        g.setAttribute("aria-hidden", "true");
        g.inert = true;
        Object.assign(g.style, {
          position: "absolute",
          left: `${el.offsetLeft}px`,
          top: `${el.offsetTop}px`,
          width: `${el.offsetWidth}px`,
          margin: "0",
          pointerEvents: "none",
        });
        return [el, g];
      }),
    );
    return { els, copies, tops: new Map(els.map((el) => [el, el.offsetTop])) };
  };
  // `fadeAll`: text in both states fades out and in like the rest, rather
  // than staying or gliding.
  const crossFade = (card, snap, glide, fadeAll = false) => {
    card.querySelectorAll(":scope > .card-ghost").forEach((g) => g.remove());
    const now = shownText(card);
    const kept = fadeAll ? [] : now.filter((el) => snap.els.includes(el));
    // wider screens: text in both states (the project list) glides from
    // where it sat to where it now sits, in step with the card's height
    if (glide)
      kept.forEach((el) => {
        const dy = snap.tops.get(el) - el.offsetTop;
        if (Math.abs(dy) < 1) return;
        el.animate(
          [{ transform: `translateY(${dy}px)` }, { transform: "none" }],
          { duration: glide.duration, easing: glide.easing },
        );
      });
    // what disappeared fades out where it was
    snap.els
      .filter((el) => !kept.includes(el))
      .forEach((el) => {
        const g = snap.copies.get(el);
        card.append(g);
        g.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 170,
          easing: "cubic-bezier(0.4, 0, 1, 1)",
          fill: "forwards",
        }).finished.then(
          () => g.remove(),
          () => g.remove(),
        );
      });
    // what appeared fades in once the old text is nearly gone
    now
      .filter((el) => !kept.includes(el))
      .forEach((el, i) =>
        el.animate(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 400,
            delay: 140 + i * 50,
            easing: "cubic-bezier(0.25, 1, 0.5, 1)",
            fill: "backwards",
          },
        ),
      );
  };

  const setPhoneOpen = (area, animate = true) => {
    const list = Object.values(cards);
    const move = animate && phone.matches && !reduceMotion.matches;
    const before = new Map(list.map((c) => [c, c.offsetHeight]));
    const snaps = new Map(
      move
        ? Object.entries(cards)
            .filter(([a, c]) => c.classList.contains("m-open") !== (a === area))
            .map(([, c]) => [c, snapText(c)])
        : [],
    );
    const changed = [];
    Object.entries(cards).forEach(([a, card]) => {
      const on = a === area;
      if (card.classList.contains("m-open") !== on) changed.push(card);
      card.classList.toggle("m-open", on);
      card
        .querySelector(".area-toggle")
        .setAttribute("aria-expanded", String(on));
    });
    changed.forEach(turnMarker);
    if (!move) return;
    // Measure every card's new height before animating any of them: cards in
    // the row stretch to match each other, so an animation started on one card
    // would change what the next card measures.
    list.forEach((card) =>
      card.getAnimations().forEach((a) => a.id === "unfold" && a.cancel()),
    );
    const after = new Map(list.map((c) => [c, c.offsetHeight]));
    // one shared duration, so the cards move as one and finish together
    const opening = area != null;
    const duration = opening ? 560 : 440;
    list.forEach((card) => {
      const from = before.get(card);
      const to = after.get(card);
      if (Math.abs(from - to) < 2) return;
      card.style.overflow = "hidden";
      const anim = card.animate(
        [{ height: `${from}px` }, { height: `${to}px` }],
        { duration, easing: UNFOLD },
      );
      anim.id = "unfold";
      anim.finished.then(
        () => (card.style.overflow = ""),
        () => {},
      );
    });
    // the old text fades out where it was as the new text fades in
    changed.forEach((card) => {
      if (snaps.has(card)) crossFade(card, snaps.get(card));
    });
  };
  // ---------- wider screens: a card opens in the middle of the stack ----------
  // The three cards stack, all short. Opening one (its +, or its word in the
  // intro) lifts it out of the stack and unfolds it in the middle of the
  // research column, over a veil that darkens and blurs the rest of the
  // column. Its −, Escape, the veil or a click elsewhere folds it back into
  // its place. The stack's rows hold their heights while a card is out, so
  // nothing else on the page moves.
  const stack = document.querySelector(".col-right");
  const veil = document.createElement("div");
  veil.className = "stack-veil";
  veil.setAttribute("aria-hidden", "true");
  if (stack) stack.append(veil);
  let openArea = null;
  const home = new Map(); // each card's place in the stack while one is out
  const OPEN_TIMING = { duration: 560, easing: UNFOLD, fill: "forwards" };
  const CLOSE_TIMING = {
    duration: 440,
    easing: "cubic-bezier(0.45, 0, 0.2, 1)",
    fill: "forwards",
  };

  const freeze = () => {
    Object.values(cards).forEach((card) =>
      home.set(card, {
        top: card.offsetTop,
        height: card.offsetHeight,
        left: card.offsetLeft,
        width: card.offsetWidth,
      }),
    );
    stack.style.gridTemplateRows = [...home.values()]
      .sort((a, b) => a.top - b.top)
      .map((row) => `${row.height}px`)
      .join(" ");
  };
  const thaw = () => {
    stack.style.gridTemplateRows = "";
    home.clear();
  };
  // While a card changes size, its text keeps the width (and the gaps) it
  // will have at the end, so lines never rewrap mid-motion and nothing
  // below them jumps. The card clips whatever runs past its edge meanwhile.
  const lockText = (card) => {
    const cs = getComputedStyle(card);
    const w =
      card.clientWidth -
      parseFloat(cs.paddingLeft) -
      parseFloat(cs.paddingRight);
    const els = shownText(card).concat(card.querySelector(":scope > h2") || []);
    // read every margin (an auto one included) before setting any width
    const margins = els.map((el) => getComputedStyle(el).marginTop);
    els.forEach((el, i) => {
      el.style.width = `${w}px`;
      el.style.marginTop = margins[i];
    });
    card.locked = els;
  };
  const unlockText = (card) => {
    (card.locked || []).forEach((el) => {
      el.style.width = "";
      el.style.marginTop = "";
    });
    card.locked = null;
  };
  // back in its place, with nothing left over from the motion
  const settle = (card) => {
    if (card.motion) card.motion.cancel();
    card.motion = null;
    unlockText(card);
    card.classList.remove("is-out");
    card.style.top = "";
    card.style.left = "";
    card.style.right = "";
    card.style.width = "";
    card.style.height = "";
    card.style.minHeight = "";
    card.style.overflow = "";
    card.querySelectorAll(":scope > .card-ghost").forEach((g) => g.remove());
    if (!openArea) thaw();
  };
  const setInert = (on) =>
    Object.entries(cards).forEach(([a, card]) => {
      card.inert = on && a !== openArea;
    });

  // The top and bottom cards trade places with the card in the centre slot
  // as they open: in one movement, the card lifts out of its own place into
  // the middle of the column while the centre card glides into the place it
  // left. Folding is the same movement in reverse.
  const SLOTS = ["side0", "side1", "side2"];
  const CENTRE = "side1";
  const slotOf = (card) =>
    SLOTS.find((slot) => card.classList.contains(`slot-${slot}`));
  const setSlot = (card, slot) => {
    SLOTS.forEach((s) => card.classList.remove(`slot-${s}`));
    card.classList.add(`slot-${slot}`);
  };
  // the card out of the centre slot, the card it traded with, and where it
  // sat before, while they are traded
  let swap = null;
  let swapMotion = [];
  // Move cards to new slots, gliding every other card that moves (FLIP).
  // The card being lifted or folded is left out: it makes its own way.
  // `rows`, if given, holds the stack's rows for the new order.
  const reslot = (moves, skip, timing, rows) => {
    const all = Object.values(cards).filter((c) => c !== skip);
    // glides still running start again from where they are right now
    const first = new Map(all.map((c) => [c, c.getBoundingClientRect().top]));
    swapMotion.forEach((m) => m.cancel());
    swapMotion = [];
    moves.forEach(([card, slot]) => setSlot(card, slot));
    if (rows) stack.style.gridTemplateRows = rows;
    if (!timing) return;
    swapMotion = all
      .map((c) => {
        const dy = first.get(c) - c.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return null;
        return c.animate(
          [{ transform: `translateY(${dy}px)` }, { transform: "none" }],
          timing,
        );
      })
      .filter(Boolean);
  };
  // where a card sits in the column right now, partway through a motion included
  const boxIn = (card) => ({
    top: card.offsetTop,
    height: card.offsetHeight,
    left: card.offsetLeft,
    width: card.offsetWidth,
  });

  function closeCard(animate = true) {
    if (!openArea) return;
    const card = cards[openArea];
    openArea = null;
    setInert(false);
    stack.classList.remove("has-open");
    const move = animate && !reduceMotion.matches && card.animate;
    // start from wherever the card is right now, even mid-motion
    const from = boxIn(card);
    const snap = move ? snapText(card) : null;
    if (card.motion) card.motion.cancel();
    card.motion = null;
    unlockText(card);
    card.classList.remove("d-open");
    card.querySelector(".area-toggle").setAttribute("aria-expanded", "false");
    let to = home.get(card) || from;
    // a card that traded places to open trades back as it folds: the centre
    // card glides home at the same time, and the rows take the heights of
    // the cards' own places again
    const pair = swap;
    swap = null;
    if (pair) {
      const order = new Map([
        [pair.slot, pair.a],
        [CENTRE, pair.b],
      ]);
      Object.values(cards).forEach((c) => {
        if (!order.has(slotOf(c))) order.set(slotOf(c), c);
      });
      const rows = SLOTS.map((s) => {
        const c = order.get(s);
        return `${(home.get(c) || boxIn(c)).height}px`;
      }).join(" ");
      reslot(
        [
          [pair.a, pair.slot],
          [pair.b, CENTRE],
        ],
        card,
        move ? { duration: CLOSE_TIMING.duration, easing: CLOSE_TIMING.easing } : null,
        rows,
      );
      to = pair.origin;
    }
    if (!move) {
      settle(card);
      return;
    }
    turnMarker(card);
    card.style.overflow = "clip";
    // lay the short card's text out where it will end up, so it fades in
    // without rewrapping as the card widens
    card.style.top = `${to.top}px`;
    card.style.left = `${to.left}px`;
    card.style.width = `${to.width}px`;
    card.style.height = `${to.height}px`;
    lockText(card);
    crossFade(card, snap, null, true);
    const anim = card.animate(
      [
        {
          top: `${from.top}px`,
          height: `${from.height}px`,
          left: `${from.left}px`,
          width: `${from.width}px`,
        },
        {
          top: `${to.top}px`,
          height: `${to.height}px`,
          left: `${to.left}px`,
          width: `${to.width}px`,
        },
      ],
      CLOSE_TIMING,
    );
    card.motion = anim;
    anim.finished.then(
      () => {
        if (card.motion !== anim) return;
        settle(card);
      },
      () => {},
    );
  }

  function openCard(area, animate = true, reveal = false) {
    if (!stack || openArea === area) return;
    if (openArea) closeCard(false);
    const card = cards[area];
    const move = animate && !reduceMotion.matches && !!card.animate;
    // where the card is now: in its place, or partway through folding back
    const from = boxIn(card);
    // a card still folding back lands at once
    Object.values(cards).forEach((c) => {
      if (c.classList.contains("is-out")) settle(c);
    });
    const centre = Object.values(cards).find((c) => slotOf(c) === CENTRE);
    if (centre && centre !== card) {
      const slot = slotOf(card);
      swap = { a: card, b: centre, slot, origin: from };
      reslot(
        [
          [card, CENTRE],
          [centre, slot],
        ],
        card,
        move ? { duration: OPEN_TIMING.duration, easing: OPEN_TIMING.easing } : null,
      );
    }
    liftCard(area, move, reveal, from);
  }

  function liftCard(area, move, reveal, start) {
    const card = cards[area];
    if (card.motion) settle(card);
    if (!home.size) freeze();
    const from = start || home.get(card);
    const snap = move ? snapText(card) : null;
    openArea = area;
    card.classList.add("is-out", "d-open");
    // it lands in the middle of the column at 80% of its width, centred
    // across and down (or at the column's top, if it is taller than it)
    const w = Math.round(stack.clientWidth * 0.8);
    const left = Math.round((stack.clientWidth - w) / 2);
    card.style.right = "auto";
    card.style.left = `${left}px`;
    card.style.width = `${w}px`;
    const h = card.offsetHeight;
    const top = Math.max(0, Math.round((stack.clientHeight - h) / 2));
    card.style.top = `${top}px`;
    stack.classList.add("has-open");
    setInert(true);
    card.querySelector(".area-toggle").setAttribute("aria-expanded", "true");
    if (reveal) showOpenCard(area);
    if (!move) return;
    turnMarker(card);
    card.style.overflow = "clip";
    // the text is set at the open card's width from the first frame, so it
    // never rewraps (and nothing below it jumps) while the card narrows
    lockText(card);
    crossFade(card, snap, OPEN_TIMING);
    const anim = card.animate(
      [
        {
          top: `${from.top}px`,
          height: `${from.height}px`,
          left: `${from.left}px`,
          width: `${from.width}px`,
        },
        { top: `${top}px`, height: `${h}px`, left: `${left}px`, width: `${w}px` },
      ],
      OPEN_TIMING,
    );
    card.motion = anim;
    anim.finished.then(
      () => {
        if (card.motion !== anim) return;
        anim.cancel();
        card.motion = null;
        card.style.overflow = "";
        unlockText(card);
      },
      () => {},
    );
  }

  // bring the opened card into view if it sits off screen
  function showOpenCard(area) {
    const card = cards[area];
    const top =
      stack.getBoundingClientRect().top + parseFloat(card.style.top || 0);
    if (top < 0 || top > window.innerHeight - 160) {
      window.scrollTo({
        top: window.scrollY + top - 24,
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    }
  }

  // a new window size: put the open card back and lift it out again
  let refit = 0;
  window.addEventListener("resize", () => {
    if (phone.matches || !openArea) return;
    cancelAnimationFrame(refit);
    refit = requestAnimationFrame(() => {
      const area = openArea;
      if (!area || phone.matches) return;
      closeCard(false);
      openCard(area, false);
    });
  });

  let cardsOnPhone = null;
  const syncCardsForScreen = () => {
    // act only when the page really crosses between phone and wider layouts
    if (cardsOnPhone === phone.matches) return;
    cardsOnPhone = phone.matches;
    closeCard(false);
    if (phone.matches) {
      const open = Object.keys(cards).find((a) =>
        cards[a].classList.contains("m-open"),
      );
      setPhoneOpen(open, false);
      markDeck();
    }
  };

  // the card whose word is showing in the intro wears a faint ring
  const markNow = (area) =>
    Object.entries(cards).forEach(([a, card]) =>
      card.classList.toggle("is-now", a === area),
    );

  const feature = (area) => {
    showWord(words.findIndex((w) => w.dataset.area === area));
    // keep rotating, starting a fresh turn from the word just opened
    restartRotation();
    if (phone.matches) {
      // a word in the intro opens its card and brings the row into view
      setPhoneOpen(area);
      showCard(deckCards.indexOf(cards[area]));
      if (deck) glideToEl(deck);
      return;
    }
    openCard(area, true, true);
  };

  // Escape, the veil, or a click anywhere outside the open card folds it back
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || phone.matches || !openArea) return;
    if (document.querySelector("dialog[open], .rotator.is-open")) return;
    const card = cards[openArea];
    const hadFocus = card.contains(document.activeElement);
    closeCard();
    if (hadFocus) card.querySelector(".area-toggle").focus();
  });
  document.addEventListener("click", (e) => {
    if (phone.matches || !openArea || !e.target.isConnected) return;
    if (cards[openArea].contains(e.target)) return;
    if (e.target.closest(".rotator, dialog")) return;
    closeCard();
  });

  document.querySelectorAll(".area-toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const area = toggle.dataset.area;
      if (!phone.matches) {
        if (openArea === area) closeCard();
        else openCard(area, true, true);
        return;
      }
      const isOpen = cards[area].classList.contains("m-open");
      setPhoneOpen(isOpen ? null : area);
      if (!isOpen) showCard(deckCards.indexOf(cards[area]));
    });
  });
  syncCardsForScreen();
  phone.addEventListener("change", syncCardsForScreen);

  // ---------- rotating word ----------

  const rotator = document.querySelector(".rotator");
  const words = rotator ? [...rotator.querySelectorAll(".rot-word")] : [];
  let currentWord = Math.max(
    0,
    words.findIndex((w) => w.classList.contains("is-current")),
  );
  let timer = 0;
  let paused = false;
  const rotating = () => root.classList.contains("motion-ok");
  // open: all three words shown, one per line (the words wait meanwhile).
  // hold: the 2s rest after the list folds back, before the words turn again.
  let open = false;
  let hold = 0;
  const HOLD = 2000;
  const statement = rotator ? rotator.closest(".statement") : null;

  // The slot is as wide as the word showing, so it reads in line with "working on".
  // On phones the slot keeps the width of the longest word, so the line never
  // reflows or wraps as the words change.
  const narrow = window.matchMedia("(max-width: 700px)");
  const sizeRotator = () => {
    if (!rotator || !rotating()) return;
    const w = narrow.matches || open
      ? Math.max(...words.map((word) => word.offsetWidth))
      : words[currentWord].offsetWidth;
    rotator.style.setProperty("--rot-w", `${w}px`);
  };
  if (document.fonts) document.fonts.ready.then(sizeRotator);
  window.addEventListener("resize", sizeRotator);
  // text-only zoom or a late font resizes the words without a resize event
  if (window.ResizeObserver && words.length) {
    const wordSizes = new ResizeObserver(() => sizeRotator());
    words.forEach((word) => wordSizes.observe(word));
  }

  // Only the visible word is reachable while the words take turns or rest
  // as a stack; all three are once the stack is open.
  const syncWords = () => {
    words.forEach((word, i) => {
      const hidden = rotating() && !open && i !== currentWord;
      word.tabIndex = hidden ? -1 : 0;
      if (hidden) word.setAttribute("aria-hidden", "true");
      else word.removeAttribute("aria-hidden");
      // the word showing opens the list rather than its card
      if (rotating() && !open && i === currentWord) {
        const text = word.textContent.replace(/\s+/g, " ").trim();
        word.setAttribute("aria-expanded", "false");
        word.setAttribute("aria-label", `${text}: show all three research areas`);
      } else {
        word.removeAttribute("aria-expanded");
        word.removeAttribute("aria-label");
      }
    });
  };

  const stopMotion = () => {
    words.forEach((word) => word.getAnimations().forEach((a) => a.cancel()));
    if (statement) statement.getAnimations().forEach((a) => a.cancel());
  };

  // The sentence grows or shrinks by two lines; ease its height so the
  // text below glides instead of jumping.
  const easeStatement = (from, duration, easing) => {
    const to = statement.getBoundingClientRect().height;
    if (Math.abs(to - from) < 1) return;
    statement.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration,
      easing,
    });
  };

  // The list opens and folds about a quarter faster than the words turn.
  const OPEN_MS = 260;
  const OPEN_STAGGER = 18;
  const FOLD_MS = 315;
  // Where each word is on screen right now and how visible it is, mid-motion
  // included, so a new motion can start from exactly there.
  const wordsNow = () =>
    words.map((word) => {
      const box = word.getBoundingClientRect();
      const cs = getComputedStyle(word);
      return {
        left: box.left,
        top: box.top,
        opacity: cs.visibility === "hidden" ? 0 : parseFloat(cs.opacity),
      };
    });

  // The words slide out of the stack into a list, one per line.
  function expand() {
    if (open || !rotator || !rotating()) return;
    clearInterval(timer);
    clearTimeout(hold);
    hold = 0;
    const folding = rotator.classList.contains("is-folding");
    // measured where the words are on screen (the magnetic lean included),
    // then the lean is dropped: the fan-out starts at once, from right there
    const front = words[currentWord].getBoundingClientRect();
    const before = wordsNow();
    const h0 = statement.getBoundingClientRect().height;
    magnetReset();
    stopMotion();
    open = true;
    foldToken++;
    rotator.classList.remove("is-folding");
    rotator.classList.add("is-open");
    syncWords();
    sizeRotator();
    words.forEach((word, i) => {
      const to = word.getBoundingClientRect();
      // from the stack: hidden words start behind the front one; mid-fold,
      // each word starts from where it is
      const from =
        folding || i === currentWord
          ? before[i]
          : { left: front.left, top: front.top, opacity: 0 };
      const order = folding ? 0 : (i - currentWord + words.length) % words.length;
      word.animate(
        [
          {
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`,
            opacity: from.opacity,
          },
          { transform: "none", opacity: 1 },
        ],
        { duration: OPEN_MS, delay: order * OPEN_STAGGER, easing: RISE, fill: "backwards" },
      );
    });
    easeStatement(h0, OPEN_MS, RISE);
  }

  // The word rests for two seconds, then the words take turns again.
  const holdThenRotate = () => {
    clearInterval(timer);
    clearTimeout(hold);
    hold = setTimeout(() => {
      hold = 0;
      if (open) return;
      // a mouse still resting on the word doesn't hold it; keyboard focus does
      const focused = document.activeElement;
      paused = rotator.contains(focused) && focused.matches(":focus-visible");
      tick();
      startRotation();
    }, HOLD);
  };

  // The list slides back into a stack with word i in front. It can start
  // while the list is still opening or folding (a word chosen mid-motion), and
  // resolves true only for the fold that actually finishes.
  let foldToken = 0;
  function collapse(i = currentWord) {
    const folding = rotator.classList.contains("is-folding");
    if (!open && !folding) return Promise.resolve(false);
    open = false;
    const token = ++foldToken;
    const before = wordsNow();
    const h0 = statement.getBoundingClientRect().height;
    stopMotion();
    if (i !== currentWord) {
      words[currentWord].classList.remove("is-current");
      words[i].classList.add("is-current");
      currentWord = i;
      markNow(words[i].dataset.area);
    }
    rotator.classList.remove("is-open");
    rotator.classList.add("is-folding");
    syncWords();
    sizeRotator();
    const FOLD_IN = "cubic-bezier(0.5, 0, 0.2, 1)";
    const moves = words.map((word, k) => {
      const to = word.getBoundingClientRect();
      return word.animate(
        [
          {
            transform: `translate(${before[k].left - to.left}px, ${before[k].top - to.top}px)`,
            opacity: before[k].opacity,
          },
          { transform: "none", opacity: k === currentWord ? 1 : 0 },
        ],
        { duration: FOLD_MS, easing: FOLD_IN },
      );
    });
    easeStatement(h0, FOLD_MS, FOLD_IN);
    return Promise.all(moves.map((a) => a.finished))
      .then(
        () => true,
        () => false,
      )
      .then((finished) => {
        if (!finished || open || token !== foldToken) return false;
        rotator.classList.remove("is-folding");
        holdThenRotate();
        return true;
      });
  }

  function showWord(i) {
    if (i < 0 || i === currentWord) return;
    const out = words[currentWord];
    const into = words[i];
    out.classList.remove("is-current");
    into.classList.add("is-current");
    currentWord = i;
    if (rotating()) markNow(into.dataset.area);
    // focus left on the word (after a click) moves to the word now showing
    const hadFocus = document.activeElement === out;
    syncWords();
    if (hadFocus) into.focus({ preventScroll: true });
    sizeRotator();
    // The new word rises into the slot as the old one slides up and away.
    const folding = rotator && rotator.classList.contains("is-folding");
    if (rotating() && !open && !folding && into.animate) {
      const timing = { duration: 550, easing: RISE };
      out.animate(
        [
          { visibility: "visible", transform: "translateY(0)" },
          { visibility: "visible", transform: "translateY(-160%)" },
        ],
        timing,
      );
      into.animate(
        [{ transform: "translateY(160%)" }, { transform: "translateY(0)" }],
        timing,
      );
    }
  }

  // The words take turns for as long as the page is open. They pause while a
  // mouse rests on them, the keyboard is on them or the list is open, and for
  // two seconds after the list folds back.
  const tick = () => {
    if (open || hold || paused || document.hidden) return;
    // nothing moves behind an open popup, so its blurred backdrop stays still
    if (document.querySelector("dialog[open]")) return;
    showWord((currentWord + 1) % words.length);
  };

  let started = false;
  const startRotation = () => {
    if (!rotating() || words.length < 2 || open || hold) return;
    started = true;
    clearInterval(timer);
    timer = setInterval(tick, 1900);
  };

  function restartRotation() {
    if (started) startRotation();
  }

  if (rotator) {
    // The first click unfolds the words; a word chosen from the list folds
    // them back, then opens its card. Without motion the three words are a
    // plain sentence and each opens its card at once.
    // a click darkens the word for a moment, then it fades quickly back
    const pressFlash = (word) => {
      if (!word.animate || reduceMotion.matches) return;
      word.animate(
        [
          { filter: "brightness(1)" },
          { filter: "brightness(0.78)", offset: 0.18 },
          { filter: "brightness(1)" },
        ],
        { duration: 380, easing: "ease-out" },
      );
    };
    words.forEach((word, i) =>
      word.addEventListener("click", () => {
        pressFlash(word);
        if (!rotating()) {
          feature(word.dataset.area);
          return;
        }
        const folding = rotator.classList.contains("is-folding");
        if (!open && !folding) {
          // the list fans out at once, from wherever the word is leaning
          expand();
          return;
        }
        // open, still opening or already folding: the word clicked is the
        // choice, even mid-motion
        collapse(i).then((done) => {
          if (done && !open) feature(word.dataset.area);
        });
      }),
    );
    // a click or tap anywhere else folds the list back
    document.addEventListener(
      "click",
      (e) => {
        if (open && !rotator.contains(e.target)) collapse();
      },
      true,
    );
    rotator.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && open) {
        collapse();
        words[currentWord].focus();
      }
    });
    // the keyboard leaving the list folds it back too
    rotator.addEventListener("focusout", (e) => {
      if (open && e.relatedTarget && !rotator.contains(e.relatedTarget))
        collapse();
    });
    // Hovering or focusing a word in the open list lights up the card it opens.
    words.forEach((word) => {
      const card = cards[word.dataset.area];
      if (!card) return;
      const on = () => {
        if (!rotating() || open) card.classList.add("is-hinted");
      };
      const off = () => card.classList.remove("is-hinted");
      word.addEventListener("pointerenter", on);
      word.addEventListener("pointerleave", off);
      word.addEventListener("focus", on);
      word.addEventListener("blur", off);
      word.addEventListener("click", off);
    });
    // A tap leaves focus on the word, so only a mouse or the keyboard pauses it.
    rotator.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") paused = true;
    });
    rotator.addEventListener("pointerleave", () => (paused = false));
    rotator.addEventListener("focusin", (e) => {
      if (e.target.matches(":focus-visible")) paused = true;
    });
    rotator.addEventListener("focusout", () => (paused = false));
    syncWords();
    if (rotating() && words[currentWord])
      markNow(words[currentWord].dataset.area);
  }

  // ---------- the word leans toward a mouse pointer (magnetic) ----------
  // Wider screens only. Near the pointer, the word leans a little toward it
  // (5% of the distance) and settles back when the pointer leaves. A spring
  // updated once per frame moves it, so the motion stays smooth however fast
  // or unevenly the mouse reports. Off on phones, touch screens, with Reduce
  // Motion, and while the list is open.
  const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const PULL = 0.05; // how far the word follows the pointer
  const REACH = 36; // px around the word where the pull starts
  const LET_GO = 48; // px where it lets go (a little wider, so the edge can't flicker)
  const STIFF = 0.09; // spring pull toward the target, per frame
  const DAMP = 0.74; // how much speed carries over, per frame
  let pullX = 0; // where the word is now
  let pullY = 0;
  let velX = 0;
  let velY = 0;
  let goalX = 0; // where it is heading
  let goalY = 0;
  let pulling = false;
  let springFrame = 0;
  let onRest = null; // runs once the word is back home and still
  const springStep = () => {
    velX = (velX + (goalX - pullX) * STIFF) * DAMP;
    velY = (velY + (goalY - pullY) * STIFF) * DAMP;
    pullX += velX;
    pullY += velY;
    const still =
      Math.abs(goalX - pullX) < 0.05 &&
      Math.abs(goalY - pullY) < 0.05 &&
      Math.abs(velX) < 0.02 &&
      Math.abs(velY) < 0.02;
    if (still) {
      pullX = goalX;
      pullY = goalY;
      velX = 0;
      velY = 0;
    }
    rotator.style.translate =
      pullX === 0 && pullY === 0
        ? ""
        : `${pullX.toFixed(2)}px ${pullY.toFixed(2)}px`;
    if (still) {
      springFrame = 0;
      if (onRest && goalX === 0 && goalY === 0) {
        const done = onRest;
        onRest = null;
        done();
      }
      return;
    }
    springFrame = requestAnimationFrame(springStep);
  };
  const aim = (x, y) => {
    goalX = x;
    goalY = y;
    if (!springFrame) springFrame = requestAnimationFrame(springStep);
  };
  const release = () => {
    if (!pulling) return;
    pulling = false;
    aim(0, 0);
  };
  // Glide the word back to rest, then run next: so a click never shows the
  // list jumping from a pulled position.
  let settling = false;
  function settleThen(next) {
    if (settling) return;
    pulling = false;
    if (Math.abs(pullX) < 0.3 && Math.abs(pullY) < 0.3) {
      magnetReset();
      next();
      return;
    }
    settling = true;
    onRest = () => {
      settling = false;
      next();
    };
    aim(0, 0);
  }
  function magnetReset() {
    if (!rotator) return;
    cancelAnimationFrame(springFrame);
    springFrame = 0;
    pulling = false;
    pullX = pullY = velX = velY = goalX = goalY = 0;
    rotator.style.translate = "";
  }
  if (rotator && words.length) {
    // Where the word sits at rest, measured once and reused: reading layout
    // on every mouse move can force the browser to lay the page out mid-frame
    // while something else is animating. Scrolling, resizing, a new word or a
    // second's age makes it measure again.
    let restBox = null;
    const forgetBox = () => (restBox = null);
    window.addEventListener("scroll", forgetBox, { passive: true });
    window.addEventListener("resize", forgetBox);
    window.addEventListener(
      "pointermove",
      (e) => {
        if (
          e.pointerType !== "mouse" ||
          settling ||
          phone.matches ||
          !fineHover.matches ||
          reduceMotion.matches ||
          !rotating() ||
          open ||
          rotator.classList.contains("is-folding")
        ) {
          release();
          return;
        }
        // where the word sits at rest (its box minus the current lean)
        const now = performance.now();
        if (!restBox || restBox.word !== currentWord || now - restBox.at > 1000) {
          const b = words[currentWord].getBoundingClientRect();
          restBox = {
            left: b.left - pullX,
            top: b.top - pullY,
            width: b.width,
            height: b.height,
            word: currentWord,
            at: now,
          };
        }
        const box = restBox;
        const left = box.left;
        const top = box.top;
        const edge = pulling ? LET_GO : REACH;
        const near =
          e.clientX > left - edge &&
          e.clientX < left + box.width + edge &&
          e.clientY > top - edge &&
          e.clientY < top + box.height + edge;
        if (!near) {
          release();
          return;
        }
        pulling = true;
        aim(
          (e.clientX - (left + box.width / 2)) * PULL,
          (e.clientY - (top + box.height / 2)) * PULL,
        );
      },
      { passive: true },
    );
    document.documentElement.addEventListener("mouseleave", release);
    window.addEventListener("blur", release);
  }

  // ---------- link previews: the open graph image, on hover or keyboard focus ----------

  const previewLinks = [...document.querySelectorAll("a[data-og]")];
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (previewLinks.length) {
    const card = document.createElement("div");
    card.className = "og";
    card.setAttribute("aria-hidden", "true");
    card.innerHTML =
      '<div class="og-media"></div><div class="og-text"><span class="og-site"></span><span class="og-title"></span></div>';
    document.body.append(card);
    const media = card.querySelector(".og-media");
    const site = card.querySelector(".og-site");
    const title = card.querySelector(".og-title");

    const typeCard = (name, sub) => {
      const block = document.createElement("div");
      block.className = "og-type";
      block.innerHTML =
        '<span class="og-type-name"></span><span class="og-type-sub"></span>';
      block.firstChild.textContent = name;
      block.lastChild.textContent = sub;
      return block;
    };

    // LinkedIn and email: a profile card with the portrait already on the
    // page, so it costs no extra download
    const profileCard = () => {
      const block = document.createElement("div");
      block.className = "og-profile";
      block.innerHTML =
        '<span class="og-banner"></span><img class="og-avatar" alt="" /><span class="og-who"><span class="og-name">Felix Zhan</span><span class="og-role">PhD student, MIT EECS</span></span>';
      const avatar = block.querySelector("img");
      const photo = document.querySelector(".portrait img");
      avatar.addEventListener("error", () => avatar.remove());
      avatar.src = photo ? photo.currentSrc || photo.src : "images/felix-240.webp";
      return block;
    };

    // One media element per link, built once and reused.
    const mediaFor = new Map();
    const getMedia = (link) => {
      if (mediaFor.has(link)) return mediaFor.get(link);
      let node;
      if (link.dataset.og === "card") {
        node = profileCard();
      } else if (link.dataset.og === "paper") {
        // no publisher image to borrow: a typographic card with the journal
        node = typeCard(link.dataset.ogSite || "", "Open the paper");
      } else {
        node = new Image();
        node.alt = "";
        node.decoding = "async";
        node.referrerPolicy = "no-referrer";
        node.src = link.dataset.og;
        // logos show whole, on white, instead of being cropped to fill
        if (link.dataset.ogFit === "contain") node.classList.add("og-contain");
        // If the publisher's image won't load, fall back to a typographic card.
        node.addEventListener("error", () => {
          const fallback = typeCard(
            link.dataset.ogSite || "",
            "Open the paper",
          );
          mediaFor.set(link, fallback);
          if (media.firstChild === node) media.replaceChildren(fallback);
        });
      }
      mediaFor.set(link, node);
      return node;
    };

    let active = null;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let frame = 0;

    const place = (px, py) => {
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      let left = px + 18;
      let top = py + 22;
      if (left + w > window.innerWidth - 12) left = px - w - 18;
      if (top + h > window.innerHeight - 12) top = py - h - 18;
      return [Math.max(12, left), Math.max(12, top)];
    };

    const follow = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      if (active && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)) {
        frame = requestAnimationFrame(follow);
      } else {
        frame = 0;
      }
    };

    const moveTo = (px, py, jump) => {
      [tx, ty] = place(px, py);
      if (jump || reduceMotion.matches) {
        x = tx;
        y = ty;
        card.style.transform = `translate(${x}px, ${y}px)`;
      } else if (!frame) {
        frame = requestAnimationFrame(follow);
      }
    };

    const open = (link) => {
      active = link;
      media.replaceChildren(getMedia(link));
      site.textContent = link.dataset.ogSite || "";
      title.textContent = link.dataset.ogTitle || link.textContent.trim();
      card.classList.add("is-open");
    };

    const close = (link) => {
      if (active !== link) return;
      active = null;
      card.classList.remove("is-open");
    };

    previewLinks.forEach((link) => {
      link.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch" || !canHover.matches) return;
        open(link);
        moveTo(e.clientX, e.clientY, true);
      });
      link.addEventListener("pointermove", (e) => {
        if (active === link) moveTo(e.clientX, e.clientY, false);
      });
      link.addEventListener("pointerleave", () => close(link));
      link.addEventListener("focus", () => {
        if (!link.matches(":focus-visible")) return;
        open(link);
        const box = link.getBoundingClientRect();
        moveTo(box.left, box.bottom - 8, true);
      });
      link.addEventListener("blur", () => close(link));
    });

    window.addEventListener("scroll", () => active && close(active), {
      passive: true,
    });

    // Warm the images once the page is idle so the first hover is instant.
    // Phones can't hover, so they never download the preview images.
    const warm = () => previewLinks.forEach(getMedia);
    if (canHover.matches) {
      if ("requestIdleCallback" in window)
        requestIdleCallback(warm, { timeout: 3000 });
      else setTimeout(warm, 1500);
    }
  }

  // ---------- experience detail panel ----------

  const detail = document.querySelector(".detail");
  // opens the panel with a title and its contents; null where dialogs aren't supported
  let openDetail = null;
  if (detail && detail.showModal) {
    const detailTitle = detail.querySelector("#detail-title");
    const detailBody = detail.querySelector(".detail-body");
    openDetail = (title, body) => {
      detailTitle.textContent = title;
      detailBody.replaceChildren(body);
      detail.showModal();
    };
    document.querySelectorAll(".exp-item").forEach((item) => {
      item.addEventListener("click", () =>
        openDetail(
          item.dataset.org,
          item.nextElementSibling.content.cloneNode(true),
        ),
      );
    });
    // Closing fades the panel and its backdrop out quickly, the way they came
    // in, rather than cutting them off. Close, Escape and a backdrop click
    // all close it this way.
    let closing = 0;
    const closeDetail = () => {
      if (!detail.open || closing) return;
      if (reduceMotion.matches) {
        detail.close();
        return;
      }
      const done = () => {
        clearTimeout(closing);
        closing = 0;
        detail.removeEventListener("animationend", onEnd);
        detail.classList.remove("is-closing");
        detail.close();
      };
      const onEnd = (e) => {
        if (e.target === detail && !e.pseudoElement) done();
      };
      detail.addEventListener("animationend", onEnd);
      detail.classList.add("is-closing");
      // in case the animation never reports back
      closing = setTimeout(done, 300);
    };
    detail.addEventListener("cancel", (e) => {
      // Escape: fade out too (the browser may insist on closing at once)
      if (!e.cancelable) return;
      e.preventDefault();
      closeDetail();
    });
    detail
      .querySelector(".detail-close")
      .addEventListener("click", closeDetail);
    // a click on the darkened backdrop closes the panel
    detail.addEventListener("click", (e) => {
      if (e.target === detail) {
        const r = detail.getBoundingClientRect();
        const inside =
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom;
        if (!inside) closeDetail();
      }
    });
  }

  // ---------- experience stage ----------
  // Wider screens: every role shows at once, as its place and title; its
  // details open in the same panel as the honors. One role at a time is in
  // focus, in full ink, and the rest wait in the wings: scrolling over the
  // list moves the focus one role per gesture, and a soft highlight glides
  // to it. On phones it is a plain list with the details shown.

  const stage = document.querySelector(".stage");
  if (stage) {
    const track = stage.querySelector(".stage-track");
    const items = [...track.querySelectorAll(".stage-item")];
    const heads = items.map((item) => item.querySelector(".stage-open"));
    const dots = [...stage.querySelectorAll(".stage-dot")];
    const wide = window.matchMedia("(min-width: 701px)");
    // the panels need dialogs; without them the details stay in the list
    if (openDetail) stage.classList.add("is-live");
    const live = () => wide.matches && stage.classList.contains("is-live");

    // the highlight that glides to the role in focus
    const glow = document.createElement("li");
    glow.className = "stage-glow";
    glow.setAttribute("aria-hidden", "true");
    track.prepend(glow);

    let current = 0;
    const placeGlow = (animate) => {
      const head = heads[current];
      if (!head || !live()) return;
      if (!animate) glow.classList.add("is-still");
      glow.style.transform = `translateY(${items[current].offsetTop + head.offsetTop}px)`;
      glow.style.height = `${head.offsetHeight}px`;
      if (!animate) {
        void glow.offsetWidth;
        glow.classList.remove("is-still");
      }
    };
    const focusRole = (i, animate = true) => {
      current = Math.max(0, Math.min(items.length - 1, i));
      items.forEach((item, n) => item.classList.toggle("is-focus", n === current));
      dots.forEach((dot, n) => {
        dot.classList.toggle("is-on", n === current);
        dot.setAttribute("aria-current", String(n === current));
      });
      placeGlow(animate && !reduceMotion.matches);
    };

    // each role is a button on wider screens, and plain text on phones
    const syncHeads = () => {
      heads.forEach((head) => {
        if (live()) {
          head.setAttribute("role", "button");
          head.tabIndex = 0;
          head.setAttribute("aria-haspopup", "dialog");
        } else {
          head.removeAttribute("role");
          head.removeAttribute("tabindex");
          head.removeAttribute("aria-haspopup");
        }
      });
      placeGlow(false);
    };
    syncHeads();
    wide.addEventListener("change", syncHeads);
    // a new window size, a late font or text-only zoom moves the roles
    window.addEventListener("resize", () => placeGlow(false));
    if (document.fonts) document.fonts.ready.then(() => placeGlow(false));
    if (window.ResizeObserver)
      new ResizeObserver(() => placeGlow(false)).observe(track);

    // the panel: the role and its dates, then what the work was
    const showRole = (i) => {
      const item = items[i];
      const role = document.createElement("div");
      role.className = "role";
      const head = document.createElement("p");
      head.className = "role-head";
      const title = document.createElement("span");
      title.textContent = item.querySelector(".stage-role").textContent.trim();
      head.append(title, item.querySelector(".stage-head .when").cloneNode(true));
      const points = document.createElement("ul");
      points.append(
        ...[...item.querySelectorAll(".stage-points > li")].map((li) =>
          li.cloneNode(true),
        ),
      );
      role.append(head, points);
      openDetail(item.querySelector(".stage-org").textContent.trim(), role);
    };
    heads.forEach((head, i) => {
      head.addEventListener("click", () => {
        if (!live()) return;
        focusRole(i);
        showRole(i);
      });
      head.addEventListener("keydown", (e) => {
        if (!live() || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        focusRole(i);
        showRole(i);
      });
      // tabbing to a role brings it into focus
      head.addEventListener("focus", () => live() && focusRole(i));
    });

    // One wheel or trackpad gesture moves the focus exactly one role,
    // however small or large the gesture, so no role is ever skipped. A
    // gesture is a run of wheel events with no pause longer than 140ms: a
    // trackpad's trailing momentum belongs to its swipe, while each click of
    // a mouse wheel is its own gesture, however soon it follows the last one.
    // At the first or last role, scrolling further moves the page instead.
    let quiet = 0; // timer: the gesture has ended once the wheel is quiet
    let locked = false;
    const armUnlock = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => (locked = false), 140);
    };
    track.addEventListener(
      "wheel",
      (e) => {
        if (!live() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX))
          return;
        if (locked) {
          e.preventDefault();
          armUnlock();
          return;
        }
        if (e.deltaY === 0) return;
        const next = current + (e.deltaY > 0 ? 1 : -1);
        if (next < 0 || next >= items.length) return; // let the page scroll on
        e.preventDefault();
        focusRole(next);
        locked = true;
        armUnlock();
      },
      { passive: false },
    );
    dots.forEach((dot, i) => dot.addEventListener("click", () => focusRole(i)));
    focusRole(0, false);
  }

  // ---------- phones: accordion (Impact and honors / Experience and publications) ----------

  const accHeads = [...document.querySelectorAll(".acc-head")];
  // The parts open and close by easing their whole box, padding included,
  // so nothing jumps at the start or the end of the motion.
  const FOLD = "cubic-bezier(0.65, 0, 0.35, 1)";
  const boxOf = (el) => {
    const cs = getComputedStyle(el);
    return {
      height: cs.height,
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
      borderTopWidth: cs.borderTopWidth,
    };
  };
  const shut = {
    height: "0px",
    paddingTop: "0px",
    paddingBottom: "0px",
    borderTopWidth: "0px",
  };
  const setAcc = (head, open, animate) => {
    const parts = head
      .getAttribute("aria-controls")
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    head.setAttribute("aria-expanded", String(open));
    const move = animate && phone.matches && !reduceMotion.matches;
    parts.forEach((part) => {
      // a click mid-motion starts from where the part is right now
      const running = part.getAnimations().filter((a) => a.id === "fold");
      const from = running.length ? boxOf(part) : null;
      running.forEach((a) => a.cancel());
      if (open) {
        part.classList.remove("is-collapsed");
        if (!move) return;
        const full = boxOf(part);
        part.style.overflow = "hidden";
        const anim = part.animate(
          [
            { ...(from || shut), opacity: from ? 1 : 0 },
            { ...full, opacity: 1 },
          ],
          { duration: 520, easing: FOLD },
        );
        anim.id = "fold";
        anim.finished.then(
          () => {
            part.style.overflow = "";
            // the Experience list measures itself once it is fully shown
            window.dispatchEvent(new Event("resize"));
          },
          () => {},
        );
      } else if (move && !part.classList.contains("is-collapsed")) {
        const full = from || boxOf(part);
        part.style.overflow = "hidden";
        const anim = part.animate(
          [
            { ...full, opacity: 1 },
            { ...shut, opacity: 0 },
          ],
          { duration: 440, easing: FOLD },
        );
        anim.id = "fold";
        anim.finished.then(
          () => {
            part.classList.add("is-collapsed");
            part.style.overflow = "";
          },
          () => {},
        );
      } else {
        part.classList.add("is-collapsed");
      }
    });
  };
  accHeads.forEach((head) => {
    head.addEventListener("click", () =>
      setAcc(head, head.getAttribute("aria-expanded") !== "true", true),
    );
    // closed to start; without JavaScript everything stays open
    setAcc(head, false, false);
  });

  // ---------- phones: section menu and back-to-top ----------

  // a tapped menu item darkens at once, then fades back
  const flashLink = (link) => {
    if (!link.animate) return;
    link.getAnimations().forEach((a) => a.cancel());
    const vars = getComputedStyle(document.documentElement);
    const dark = vars.getPropertyValue("--pine").trim();
    const wash = vars.getPropertyValue("--accent-soft").trim();
    const rest = getComputedStyle(link).color;
    link.animate(
      [
        { color: rest, backgroundColor: "rgba(0, 0, 0, 0)" },
        { color: dark, backgroundColor: wash, offset: 0.12 },
        { color: rest, backgroundColor: "rgba(0, 0, 0, 0)" },
      ],
      { duration: reduceMotion.matches ? 300 : 650, easing: "ease-out" },
    );
  };

  // phones: "Say hello" and "LinkedIn" darken for a moment when tapped,
  // then fade back over about a second
  document.querySelectorAll(".intro .contact-links a").forEach((link) => {
    link.addEventListener("click", () => {
      if (!phone.matches || !link.animate) return;
      link.getAnimations().forEach((a) => a.cancel());
      const dark = getComputedStyle(document.documentElement)
        .getPropertyValue("--pine")
        .trim();
      const rest = getComputedStyle(link).color;
      link.animate(
        [
          { color: rest },
          { color: dark, offset: 0.1 },
          { color: dark, offset: 0.3 },
          { color: rest },
        ],
        { duration: 1000, easing: "ease-out" },
      );
    });
  });

  document.querySelectorAll(".m-nav a").forEach((link) => {
    link.addEventListener("click", (e) => {
      flashLink(link);
      const target = document.querySelector(link.getAttribute("href"));
      if (!target || !phone.matches) return;
      e.preventDefault();
      if (target.classList.contains("acc-head")) setAcc(target, true, true);
      glideToEl(target);
    });
  });

  const nav = document.querySelector(".m-nav");
  const toTop = document.querySelector(".to-top");
  if (toTop && nav) {
    let topFrame = 0;
    const showTop = () => {
      topFrame = 0;
      const past = nav.getBoundingClientRect().bottom < 0;
      toTop.classList.toggle("is-shown", phone.matches && past);
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!topFrame) topFrame = requestAnimationFrame(showTop);
      },
      { passive: true },
    );
    toTop.addEventListener("click", () => glideTo(0));
  }

  // ---------- phones: fit the name exactly to the screen ----------
  // The CSS sizes the name from a fixed ratio measured on one machine. Phones
  // draw fonts slightly differently, and may show a wider backup font until
  // Inter Tight loads, so on phones the name is measured as it is actually
  // drawn and sized so its letters run exactly edge to edge.
  const nameEl = document.querySelector(".name");
  const fitName = () => {
    if (!nameEl) return;
    if (!phone.matches) {
      nameEl.style.fontSize = "";
      nameEl.style.marginLeft = "";
      return;
    }
    const page = nameEl.parentElement;
    const pcs = getComputedStyle(page);
    const target =
      page.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
    const text = nameEl.textContent.replace(/\s+/g, " ").trim().toUpperCase();
    const loaded = document.fonts && document.fonts.check('400 64px "Inter Tight"');
    let k; // ink width ÷ font size
    let lsb; // left side bearing of the F ÷ font size
    if (loaded) {
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = '400 100px "Inter Tight"';
      const m = ctx.measureText(text);
      const ls = -0.045 * 100 * (text.length - 1);
      k = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight + ls) / 100;
      lsb = -m.actualBoundingBoxLeft / 100;
    } else {
      // backup font: fit the drawn width of the words instead
      const r = document.createRange();
      r.selectNodeContents(nameEl);
      const fs = parseFloat(getComputedStyle(nameEl).fontSize);
      k = r.getBoundingClientRect().width / fs;
      lsb = 0;
    }
    if (!(k > 0)) return;
    // a hair under the full width, so rounding can never push a letter out
    const size = (target * 0.998) / k;
    nameEl.style.fontSize = `${size.toFixed(2)}px`;
    nameEl.style.marginLeft = `${(-lsb * size).toFixed(2)}px`;
  };
  fitName();
  if (document.fonts) {
    document.fonts.ready.then(fitName);
    document.fonts.addEventListener?.("loadingdone", fitName);
  }
  let fitFrame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(fitName);
  });

  // ---------- name rise ----------

  const riseName = () => {
    if (!root.classList.contains("name-hidden")) return;
    root.classList.add("name-in");
    requestAnimationFrame(() => root.classList.remove("name-hidden"));
  };

  const afterReveal = () => {
    riseName();
    // the first word changes as soon as the name has settled, then every 1.9s
    setTimeout(() => {
      startRotation();
      if (started) tick();
    }, 1300);
  };

  // ---------- keypoint intro ----------

  const loader = document.querySelector(".loader");

  if (!loader || !root.classList.contains("is-loading") || !cardFigure) {
    root.classList.remove("is-loading");
    if (loader) loader.remove();
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, wait(700)]).then(afterReveal);
    return;
  }

  const loaderFigure = loader.querySelector(".figure");
  const dots = [...loaderFigure.querySelectorAll("circle:not(.head)")];
  let skipped = false;
  const skip = () => {
    skipped = true;
  };
  window.addEventListener("pointerdown", skip, { once: true });
  window.addEventListener("keydown", skip, { once: true });
  window.addEventListener("wheel", skip, { once: true, passive: true });

  const step = (ms) => wait(skipped ? 0 : ms);

  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
  });
  const fontsLoaded = document.fonts ? document.fonts.ready : Promise.resolve();
  // The last three dots wait for the page to finish loading (1.6s at most,
  // so a slow phone connection never holds the intro).
  const ready = Promise.race([
    Promise.all([pageLoaded, fontsLoaded]),
    wait(1600),
  ]);

  const done = () => {
    root.classList.remove("is-loading");
    loader.remove();
    try {
      sessionStorage.setItem("fz-intro", "1");
    } catch (e) {}
  };

  const fly = async () => {
    const box = cardFigure.getBoundingClientRect();
    const scale = Math.min(box.width / 100, box.height / 150);
    const w = 100 * scale;
    const h = 150 * scale;
    const x = box.left + (box.width - w) / 2;
    const y = box.top + (box.height - h) / 2;
    const from = loaderFigure.getBoundingClientRect();
    // the figure is hidden while its card is short: fade the loader instead
    const inView =
      box.width > 0 && box.height > 0 && y >= 0 && y + h <= window.innerHeight;

    afterReveal();

    if (skipped || !inView || !loaderFigure.animate) {
      if (loader.animate) {
        await loader.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: skipped ? 150 : 320,
          easing: "ease-out",
          fill: "forwards",
        }).finished;
      }
      return;
    }

    loaderFigure.style.transformOrigin = "0 0";
    const travel = loaderFigure.animate(
      [
        { transform: "none", color: "#0f2a1d" },
        {
          transform: `translate(${x - from.left}px, ${y - from.top}px) scale(${w / from.width})`,
          color: "#a9d18e",
        },
      ],
      {
        duration: 700,
        easing: "cubic-bezier(0.2, 0.7, 0.1, 1)",
        fill: "forwards",
      },
    );
    const reveal = loader.animate(
      [
        { backgroundColor: "rgba(255, 255, 255, 1)" },
        { backgroundColor: "rgba(255, 255, 255, 0)" },
      ],
      { duration: 520, delay: 90, easing: "ease-out", fill: "forwards" },
    );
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
      loaderFigure.classList.add("drawn");
      // hold on the finished figure before it flies into its card
      await step(1000);
    }
    await fly();
    done();
  })();
})();
