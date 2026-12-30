// Das Rad: Darstellung, Drehung, Zeiger und Wischgeste.
// Wer gewinnt, entscheidet nicht das Rad, es bekommt den Platz genannt.

import { buildSpinPath, samplePath, slotAtPointer, targetRotation } from "./wheel-math.js";
import { createTile, el } from "./poster.js";

const SVG = "http://www.w3.org/2000/svg";

function svg(tag, attributes) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

/** Scheibe wie eine Filmspule: Segmente, Trennlinien, Perforation am Rand. */
function drawDisc(count) {
  const root = svg("svg", { viewBox: "-500 -500 1000 1000", class: "disc-face" });
  const point = (radius, degrees) => {
    const a = ((degrees - 90) * Math.PI) / 180;
    return `${(radius * Math.cos(a)).toFixed(2)} ${(radius * Math.sin(a)).toFixed(2)}`;
  };
  const step = 360 / count;
  root.append(svg("circle", { r: 498, class: "disc-rim" }));
  for (let i = 0; i < count; i++) {
    const [a, b] = [(i - 0.5) * step, (i + 0.5) * step];
    root.append(svg("path", {
      d: `M0 0L${point(446, a)}A446 446 0 0 1 ${point(446, b)}Z`,
      class: i % 2 ? "disc-odd" : "disc-even",
    }));
  }
  const holes = count * Math.round(80 / count);
  for (let i = 0; i < holes; i++) {
    root.append(svg("rect", {
      x: -8, y: -486, width: 16, height: 24, rx: 4, class: "disc-hole",
      transform: `rotate(${((i + 0.5) * 360) / holes})`,
    }));
  }
  return root;
}

export function createWheel({ view, disc, pointer, onPass, onSwipe, prefersReducedMotion }) {
  let count = 0;
  let rotation = 0;
  let spinning = false;
  let bend = 0;
  let bendFrame = 0;

  const show = (angle) => {
    rotation = angle;
    disc.style.transform = `rotate(${angle}deg)`;
  };

  // Der Zeiger wird an jeder Segmentgrenze weggedrückt und federt zurück.
  function relax() {
    bend *= 0.8;
    pointer.style.transform = `rotate(${bend.toFixed(2)}deg)`;
    if (Math.abs(bend) > 0.1) bendFrame = requestAnimationFrame(relax);
    else {
      bendFrame = 0;
      pointer.style.transform = "";
    }
  }
  function kick(direction) {
    bend = direction * 26;
    if (!bendFrame) bendFrame = requestAnimationFrame(relax);
  }

  function setFilms(slots) {
    count = slots.length;
    disc.replaceChildren();
    show(0);
    if (!count) return;
    disc.append(drawDisc(count));
    slots.forEach((film, i) => {
      const spoke = el("div", "spoke");
      spoke.style.transform = `rotate(${(i * 360) / count}deg)`;
      spoke.append(createTile(film));
      disc.append(spoke);
    });
    onPass(0);
  }

  const tileAt = (slot) => disc.querySelectorAll(".tile")[slot];

  async function spinTo(slot, { direction = -1, swiped = false, turns, duration, edge }) {
    if (spinning || !count) return false;
    spinning = true;
    view.style.setProperty("--spin", `${duration}ms`);
    view.classList.add("is-spinning");
    const to = targetRotation({ from: rotation, slot, count, turns, direction });
    try {
      if (prefersReducedMotion()) {
        await disc.animate({ opacity: [1, 0] }, { duration: 160, fill: "forwards" }).finished;
        show(to);
        onPass(slot);
        disc.getAnimations().forEach((animation) => animation.cancel());
        await disc.animate({ opacity: [0, 1] }, { duration: 160 }).finished;
      } else {
        const path = buildSpinPath({
          from: rotation, to,
          windup: swiped ? 0 : direction * 9,
          offset: (edge * 360) / count,
        });
        const animation = disc.animate(
          path.map((angle) => ({ transform: `rotate(${angle}deg)` })),
          { duration, fill: "forwards" },
        );
        let last = slotAtPointer(rotation, count);
        let running = true;
        const follow = () => {
          if (!running) return;
          const current = slotAtPointer(samplePath(path, (animation.currentTime ?? 0) / duration), count);
          if (current !== last) {
            last = current;
            onPass(current);
            kick(-direction);
          }
          requestAnimationFrame(follow);
        };
        requestAnimationFrame(follow);
        await animation.finished;
        running = false;
        show(to);
        animation.cancel();
        onPass(slot);
      }
      // Winkel klein halten, sonst wächst er mit jeder Runde weiter
      show(rotation % 360);
      return true;
    } finally {
      spinning = false;
      view.classList.remove("is-spinning");
    }
  }

  // Wischen: Das Rad folgt dem Finger, ein schneller Wisch dreht es an.
  let drag = null;
  view.addEventListener("pointerdown", (event) => {
    if (spinning || !count || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    drag = { id: event.pointerId, x: event.clientX, start: rotation, moves: [[event.timeStamp, event.clientX]] };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId || spinning) return;
    const degreesPerPixel = 180 / (Math.PI * (disc.offsetWidth / 2) * 0.75);
    show(drag.start + (event.clientX - drag.x) * degreesPerPixel);
    drag.moves = [...drag.moves.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, event.clientX]];
    onPass(slotAtPointer(rotation, count));
  });
  const release = (event) => {
    if (drag?.id !== event.pointerId) return;
    const { x, start, moves } = drag;
    drag = null;
    if (spinning) return;
    const [time, from] = moves[0];
    const velocity = (event.clientX - from) / Math.max(event.timeStamp - time, 1);
    const distance = event.clientX - x;
    if (event.type === "pointerup" && Math.abs(velocity) > 0.3 && Math.abs(distance) > 24) {
      onSwipe(Math.sign(velocity));
      return;
    }
    // Zu langsam: auf den nächsten Film einrasten
    const nearest = event.type === "pointercancel" ? start : Math.round(rotation / (360 / count)) * (360 / count);
    const back = rotation;
    show(nearest);
    onPass(slotAtPointer(nearest, count));
    if (!prefersReducedMotion() && back !== nearest) {
      disc.animate(
        { transform: [`rotate(${back}deg)`, `rotate(${nearest}deg)`] },
        { duration: 220, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
    }
  };
  view.addEventListener("pointerup", release);
  view.addEventListener("pointercancel", release);

  return { setFilms, spinTo, tileAt, isSpinning: () => spinning };
}
