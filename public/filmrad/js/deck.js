// Der Stapel: Cover fliegen herein und landen übereinander.
// Wer gewinnt, entscheidet nicht der Stapel, er bekommt die Karte genannt.

import { dealOrder, dealTimes } from "./deck-timing.js";
import { createTile } from "./poster.js";

// Nur für die Optik, die Auslosung selbst nutzt crypto (selection.js)
const jitter = (range) => (Math.random() * 2 - 1) * range;
const pose = (x, y, angle, scale = 1) => `translate(${x.toFixed(1)}%, ${y.toFixed(1)}%) rotate(${angle.toFixed(1)}deg) scale(${scale})`;
const REST = pose(0, 0, 0);

export function createDeck({ view, deck, onTop, onSwipe, prefersReducedMotion }) {
  let cards = [];
  let top = 0;
  let layer = 0;
  let playing = false;

  const place = (card, transform) => {
    card.style.transform = transform;
    card.style.zIndex = ++layer;
  };
  const messy = () => pose(jitter(7), jitter(4), jitter(9));

  function setFilms(films) {
    layer = 0;
    cards = films.map(createTile);
    deck.replaceChildren(...cards);
    // Von hinten nach vorn, damit die erste Karte oben liegt
    for (let i = cards.length - 1; i >= 0; i--) place(cards[i], i ? messy() : REST);
    top = 0;
    if (cards.length) onTop(0);
  }

  function deal(slot, side, pace) {
    const card = cards[slot];
    const landing = messy();
    place(card, landing);
    top = slot;
    onTop(slot);
    card.animate(
      [
        { transform: pose(side * 95, -22 + jitter(26), side * 34 + jitter(12), 1.22), opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: landing, opacity: 1 },
      ],
      { duration: pace, easing: "cubic-bezier(.15,.75,.3,1)" },
    );
  }

  /** Der Gewinner knallt gerade auf den Stapel und drückt die anderen auseinander. */
  async function slam(slot) {
    const card = cards[slot];
    place(card, REST);
    top = slot;
    onTop(slot);
    const fall = card.animate(
      [
        { transform: pose(0, -14, -7, 1.7), opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: pose(0, 0, 0, 0.97), offset: 0.72, easing: "ease-out" },
        { transform: REST },
      ],
      { duration: 420, easing: "cubic-bezier(.5,0,.9,.6)" },
    );
    setTimeout(() => {
      cards.forEach((other, i) => {
        if (i === slot) return;
        const from = other.style.transform;
        const side = i % 2 ? 1 : -1;
        other.style.transform = pose(side * (14 + Math.random() * 26), jitter(10), side * (6 + Math.random() * 13));
        other.animate({ transform: [from, other.style.transform] }, { duration: 420, easing: "cubic-bezier(.1,.9,.3,1)" });
      });
    }, 290);
    await fall.finished;
  }

  function runDeals(slot, duration) {
    const times = dealTimes({ duration });
    const order = dealOrder({ winner: slot, count: cards.length, deals: times.length });
    return new Promise((done) => {
      const start = performance.now();
      let next = 0;
      const frame = (now) => {
        while (next < times.length - 1 && now - start >= times[next]) {
          const gap = times[next + 1] - times[next];
          deal(order[next], next % 2 ? 1 : -1, Math.min(230 + gap * 0.35, 420));
          next++;
        }
        if (next === times.length - 1 && now - start >= times[next]) done();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  async function play(slot, { duration, swiped = 0 }) {
    if (playing || !cards.length) return false;
    playing = true;
    view.classList.add("is-playing");
    try {
      if (prefersReducedMotion()) {
        await deck.animate({ opacity: [1, 0] }, { duration: 160 }).finished;
        place(cards[slot], REST);
        top = slot;
        onTop(slot);
        await deck.animate({ opacity: [0, 1] }, { duration: 160 }).finished;
        return true;
      }
      if (swiped) {
        const card = cards[top];
        const from = card.style.transform;
        card.style.zIndex = 0;
        card.style.transform = messy();
        await card.animate({ transform: [from, pose(swiped * 150, -10, swiped * 30)], opacity: [1, 0] }, { duration: 170, easing: "ease-in" }).finished;
      } else {
        // Kurz zusammendrücken, dann geht es los
        await deck.animate({ transform: ["none", "scale(.93)", "none"] }, { duration: 260, easing: "ease-in-out" }).finished;
      }
      await runDeals(slot, duration);
      await slam(slot);
      return true;
    } finally {
      playing = false;
      view.classList.remove("is-playing");
    }
  }

  // Wischen: Die oberste Karte folgt dem Finger, ein schneller Wisch startet.
  let drag = null;
  view.addEventListener("pointerdown", (event) => {
    if (playing || !cards.length || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    drag = { id: event.pointerId, x: event.clientX, rest: cards[top].style.transform, moves: [[event.timeStamp, event.clientX]] };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId || playing) return;
    const percent = ((event.clientX - drag.x) / cards[top].offsetWidth) * 100;
    cards[top].style.transform = pose(percent, 0, percent * 0.12);
    drag.moves = [...drag.moves.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, event.clientX]];
  });
  const release = (event) => {
    if (drag?.id !== event.pointerId) return;
    const { x, rest, moves } = drag;
    drag = null;
    if (playing) return;
    const [time, from] = moves[0];
    const velocity = (event.clientX - from) / Math.max(event.timeStamp - time, 1);
    if (event.type === "pointerup" && Math.abs(velocity) > 0.3 && Math.abs(event.clientX - x) > 24) {
      onSwipe(Math.sign(velocity));
      return;
    }
    const card = cards[top];
    const back = card.style.transform;
    card.style.transform = rest;
    if (!prefersReducedMotion()) card.animate({ transform: [back, rest] }, { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" });
  };
  view.addEventListener("pointerup", release);
  view.addEventListener("pointercancel", release);

  return { setFilms, play, cardAt: (slot) => cards[slot] };
}
