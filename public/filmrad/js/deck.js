// Der Stapel: In Ruhe liegt ein großes Plakat obenauf. Beim Ziehen wächst er
// über den ganzen Bildschirm, und die Plakate schießen ineinander über.
// Wer gewinnt, entscheidet nicht der Stapel, er bekommt die Karte genannt.

import { dealOrder, dealTimes } from "./deck-timing.js";
import { createTile, sharpenTile } from "./poster.js";

// Nur für die Optik, die Auslosung selbst nutzt crypto (selection.js)
const jitter = (range) => (Math.random() * 2 - 1) * range;
const pose = (x, y, angle, scale = 1) => `translate(${x.toFixed(1)}%, ${y.toFixed(1)}%) rotate(${angle.toFixed(1)}deg) scale(${scale})`;
const REST = pose(0, 0, 0);

export function createDeck({ view, deck, onSwipe, prefersReducedMotion }) {
  let films = [];
  let cards = [];
  let top = 0;
  let layer = 0;
  let playing = false;

  const place = (slot, transform) => {
    cards[slot].style.transform = transform;
    cards[slot].style.zIndex = ++layer;
    top = slot;
  };
  const messy = () => pose(jitter(3), jitter(1.5), jitter(5));

  function setFilms(next) {
    films = next;
    layer = 0;
    cards = films.map(createTile);
    deck.replaceChildren(...cards);
    // Von hinten nach vorn, damit die erste Karte oben liegt
    for (let i = cards.length - 1; i >= 0; i--) place(i, i ? messy() : REST);
    if (cards.length) sharpenTile(cards[0], films[0]);
  }

  /** Verschiebung und Größen, mit denen der Stapel den Bildschirm füllt. */
  function screenFit() {
    const rect = deck.getBoundingClientRect();
    const center = `translate(${innerWidth / 2 - rect.left - rect.width / 2}px, ${innerHeight / 2 - rect.top - rect.height / 2}px)`;
    const fill = Math.max(1, innerHeight / rect.height);
    const whole = Math.min((innerWidth * 0.94) / rect.width, (innerHeight * 0.94) / rect.height);
    return { fill: `${center} scale(${fill * 1.04})`, whole: `${center} scale(${whole})` };
  }

  // Jedes Plakat blendet über mehrere Nachfolger hinweg ein. So verschmelzen
  // sie im schnellen Teil, statt hart zu flackern.
  function deal(slot, side, gap) {
    const landing = pose(0, 0, jitter(1.2));
    place(slot, landing);
    cards[slot].animate(
      [
        { transform: pose(side * 16, jitter(8), side * 5, 1.32), opacity: 0 },
        { transform: landing, opacity: 1 },
      ],
      { duration: Math.min(360 + gap * 0.45, 600), easing: "cubic-bezier(.25,.6,.35,1)" },
    );
  }

  function rush(order, times) {
    return new Promise((done) => {
      const start = performance.now();
      let next = 0;
      const frame = (now) => {
        while (next < times.length - 1 && now - start >= times[next]) {
          deal(order[next], next % 2 ? 1 : -1, times[next + 1] - times[next]);
          next++;
        }
        if (next === times.length - 1 && now - start >= times[next]) done();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /** Der Gewinner fällt aus der Tiefe herein, bis das ganze Plakat zu sehen ist. */
  async function land(slot, { fill, whole }) {
    place(slot, REST);
    deck.style.transform = whole;
    // Die übrigen Karten verschwinden, sonst schauen ihre Kanten hervor
    cards.forEach((card, i) => {
      if (i === slot) return;
      card.style.opacity = 0;
      card.animate({ opacity: [1, 1, 0] }, { duration: 420, easing: "linear" });
    });
    deck.animate({ transform: [fill, whole] }, { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" });
    await cards[slot].animate(
      [
        { transform: pose(0, 0, -4, 1.7), opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { transform: pose(0, 0, 0.6, 0.97), offset: 0.7, easing: "ease-out" },
        { transform: REST, opacity: 1 },
      ],
      { duration: 620, easing: "cubic-bezier(.4,0,.6,1)" },
    ).finished;
  }

  /** Nach `play` bleibt der Gewinner groß stehen, bis `settle` den Stapel zurücklegt. */
  async function play(slot, { duration, swiped = 0 }) {
    if (playing || !cards.length) return false;
    playing = true;
    if (prefersReducedMotion()) {
      await deck.animate({ opacity: [1, 0] }, { duration: 160 }).finished;
      place(slot, REST);
      await deck.animate({ opacity: [0, 1] }, { duration: 160 }).finished;
      return true;
    }
    const fit = screenFit();
    view.classList.add("is-playing");
    if (swiped) {
      const card = cards[top];
      const from = card.style.transform;
      card.style.zIndex = 0;
      card.style.transform = REST;
      card.animate({ transform: [from, pose(swiped * 150, -8, swiped * 24)], opacity: [1, 0] }, { duration: 260, easing: "ease-in" });
    }
    deck.style.transform = fit.fill;
    deck.animate({ transform: ["none", "scale(.95)", fit.fill] }, { duration: 620, easing: "cubic-bezier(.5,0,.2,1)" });

    // Im schnellen Teil gedimmt, zum Schluss hell. Das hält die Helligkeits-
    // sprünge klein (WCAG 2.3.1: höchstens drei Blitze pro Sekunde).
    deck.animate(
      { opacity: [1, 0.55, 0.55, 1], offset: [0, 0.05, 0.5, 0.92] },
      { duration, easing: "linear" },
    );
    const times = dealTimes({ duration });
    await rush(dealOrder({ winner: slot, count: cards.length, deals: times.length }), times);
    sharpenTile(cards[slot], films[slot]);
    await land(slot, fit);
    return true;
  }

  function settle() {
    if (!playing) return;
    playing = false;
    view.classList.remove("is-playing");
    deck.style.transform = "";
    cards.forEach((card, i) => {
      card.style.opacity = "";
      card.style.transform = i === top ? REST : messy();
    });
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

  return { setFilms, play, settle, cardAt: (slot) => cards[slot] };
}
