(() => {
  const archive = document.querySelector(".dance-archive");
  const figure = document.querySelector(".dance-figure");
  const { POSES, EDGES, reduce } = window.felixSite;
  const desktop = matchMedia("(min-width: 901px)");
  const namespace = "http://www.w3.org/2000/svg";
  const bones = EDGES.map(() => document.createElementNS(namespace, "line"));
  const joints = POSES[0].pts.map(() => {
    const dot = document.createElementNS(namespace, "circle");
    dot.setAttribute("r", "1.85");
    return dot;
  });
  const head = figure.querySelector(".dance-head");
  figure.querySelector(".dance-bones").append(...bones);
  figure.querySelector(".dance-joints").append(...joints);

  let points = POSES[0].pts;
  let selected = 0;
  let frame = 0;

  function draw(pose) {
    bones.forEach((bone, index) => {
      const [a, b] = EDGES[index];
      bone.setAttribute("x1", pose[a][0]);
      bone.setAttribute("y1", pose[a][1]);
      bone.setAttribute("x2", pose[b][0]);
      bone.setAttribute("y2", pose[b][1]);
    });
    joints.forEach((dot, index) => {
      dot.setAttribute("cx", pose[index][0]);
      dot.setAttribute("cy", pose[index][1]);
    });
    head.setAttribute("cx", pose[0][0]);
    head.setAttribute("cy", pose[0][1]);
  }

  function showPose(index) {
    if (!desktop.matches || index === selected) return;
    selected = index;
    const next = POSES[index];
    figure.setAttribute("aria-label", `Keypoint dancer in ${next.name} pose`);
    cancelAnimationFrame(frame);
    if (reduce.matches) {
      points = next.pts;
      draw(points);
      return;
    }

    const start = performance.now();
    const from = points;
    const animate = (time) => {
      const progress = Math.min(1, (time - start) / 520);
      const eased = 1 - (1 - progress) ** 3;
      points = from.map(([x, y], i) => [
        x + (next.pts[i][0] - x) * eased,
        y + (next.pts[i][1] - y) * eased,
      ]);
      draw(points);
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  }

  draw(points);
  archive.querySelectorAll("[data-pose]").forEach((row) => {
    const show = () => showPose(Number(row.dataset.pose));
    row.addEventListener("pointerenter", show);
    row.addEventListener("focusin", show);
  });
})();
