import { CATEGORIES, MIN_SLOTS, WHEEL_SIZE } from "./config.js";
import { loadCategory } from "./data.js";
import { createPosterView, el, preloadPoster, shorten } from "./poster.js";
import { drawFilms, fillSlots, randomInt, replaceFilm, withoutSeen } from "./selection.js";
import { clearSeen, markSeen, seenIds } from "./storage.js";
import { createWheel } from "./wheel.js";

const $ = (id) => document.getElementById(id);
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const prefersReducedMotion = () => motionQuery.matches;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const state = { category: CATEGORIES[0].id, all: [], films: [], slots: [], shown: null, busy: false, request: 0 };

const poster = createPosterView({
  dialog: $("result"), light: $("result-light"), scroll: $("result-scroll"), body: $("result-body"),
});
const wheel = createWheel({
  view: $("view"), disc: $("disc"), pointer: $("pointer"), prefersReducedMotion,
  onPass: (slot) => { $("marquee").textContent = state.slots[slot] ? shorten(state.slots[slot].title) : ""; },
  onSwipe: (direction) => spin({ direction, swiped: true }),
});

const pool = () => withoutSeen(state.all, seenIds());

function setBusy(busy) {
  state.busy = busy;
  $("chips").disabled = busy;
  $("shuffle").disabled = busy || !state.films.length;
  // Nicht "disabled", sonst verliert die Tastatur beim Drehen den Fokus
  $("spin").setAttribute("aria-disabled", String(busy || !state.films.length));
  $("seen-clear").disabled = busy;
}

function showEmpty(text, label, action) {
  $("empty").hidden = false;
  $("empty-text").textContent = text;
  $("empty-action").textContent = label;
  $("empty-action").onclick = action;
}

function putOnWheel(films) {
  state.films = films;
  state.slots = fillSlots(films, MIN_SLOTS);
  wheel.setFilms(state.slots);
  $("view").classList.toggle("is-empty", !films.length);
  $("empty").hidden = true;
  $("films").replaceChildren(...films.map((film) => {
    const item = el("li");
    item.append(el("span", "", film.title), " ", el("small", "", film.year));
    return item;
  }));
  $("list-title").textContent = films.length === 1 ? "Ein Film auf dem Rad" : `${films.length} Filme auf dem Rad`;
  if (!films.length) {
    $("marquee").textContent = "";
    if (state.all.length) showEmpty("Hier hast du schon alles gesehen.", "Gemerkte löschen", forgetSeen);
    else showEmpty("In dieser Kategorie gibt es gerade keine Filme.", "Bestbewertet zeigen", () => {
      document.querySelector(`input[value="${CATEGORIES[0].id}"]`).checked = true;
      selectCategory(CATEGORIES[0].id);
    });
  }
  updateSeen();
  setBusy(state.busy);
}

function updateSeen() {
  const hidden = state.all.length - pool().length;
  $("seen").hidden = hidden === 0;
  $("seen-text").textContent = `${hidden} ${hidden === 1 ? "gesehener Film ist" : "gesehene Filme sind"} ausgeblendet.`;
}

function forgetSeen() {
  if (state.busy) return;
  clearSeen();
  putOnWheel(drawFilms(pool(), WHEEL_SIZE));
  $("spin").focus({ preventScroll: true });
}

async function selectCategory(id) {
  const request = ++state.request;
  state.category = id;
  try {
    const films = await loadCategory(id);
    if (request !== state.request) return; // inzwischen wurde etwas anderes gewählt
    state.all = films;
    putOnWheel(drawFilms(pool(), WHEEL_SIZE));
  } catch (error) {
    if (request !== state.request) return;
    console.error(error);
    state.all = [];
    putOnWheel([]);
    showEmpty("Die Filme konnten nicht geladen werden.", "Nochmal versuchen", () => selectCategory(id));
  }
}

async function spin({ direction = -1, swiped = false } = {}) {
  if (state.busy || !state.films.length) return;
  setBusy(true);
  try {
    $("live").textContent = "Das Rad dreht sich.";
    // Jeder Film liegt gleich oft auf dem Rad, also ist jeder Platz fair.
    const slot = randomInt(state.slots.length);
    const film = state.slots[slot];
    const loaded = preloadPoster(film);
    await wheel.spinTo(slot, {
      direction, swiped,
      turns: 4 + randomInt(2),
      duration: 4800 + randomInt(900),
      edge: (randomInt(77) - 38) / 100,
    });
    $("live").textContent = `Es läuft: ${film.title}, ${film.year}.`;
    const tile = wheel.tileAt(slot);
    tile.classList.add("is-winner");
    $("view").classList.add("is-landed");
    navigator.vibrate?.(30);
    await Promise.all([wait(prefersReducedMotion() ? 250 : 750), Promise.race([loaded, wait(2500)])]);
    openPoster(film, tile.getBoundingClientRect());
  } finally {
    $("view").classList.remove("is-landed");
    document.querySelector(".is-winner")?.classList.remove("is-winner");
    setBusy(false);
  }
}

function openPoster(film, origin = null) {
  state.shown = film;
  $("share-note").replaceChildren();
  poster.open(film, { origin, reducedMotion: prefersReducedMotion() });
}

async function share() {
  const film = state.shown;
  const url = new URL(location.pathname, location.origin);
  url.hash = `${state.category}/${film.tmdbId}`;
  const note = $("share-note");
  note.replaceChildren();
  if (navigator.share) {
    try {
      await navigator.share({ title: film.title, text: `Heute läuft: ${film.title} (${film.year})`, url: url.href });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url.href);
    note.textContent = "Link kopiert.";
  } catch {
    const field = el("input");
    field.readOnly = true;
    field.value = url.href;
    field.setAttribute("aria-label", "Link zum Kopieren");
    note.replaceChildren(field);
    field.select();
  }
}

/** Geteilte Links: #kategorie/tmdbId */
async function start() {
  const [category, id] = decodeURIComponent(location.hash.slice(1)).split("/");
  const known = CATEGORIES.some((entry) => entry.id === category);
  if (known) state.category = category;

  for (const { id: value, label } of CATEGORIES) {
    const chip = el("label", "chip");
    const input = el("input");
    Object.assign(input, { type: "radio", name: "kategorie", value, checked: value === state.category });
    input.addEventListener("change", () => selectCategory(value));
    chip.append(input, el("span", "", label));
    $("chips").append(chip);
  }
  document.querySelector(".chip input:checked").parentElement.scrollIntoView({ block: "nearest", inline: "center" });
  await selectCategory(state.category);
  const film = known && state.all.find((entry) => String(entry.tmdbId) === id);
  if (film) openPoster(film);
}

$("spin").addEventListener("click", () => spin());
$("shuffle").addEventListener("click", () => {
  if (state.busy) return;
  putOnWheel(drawFilms(pool(), WHEEL_SIZE, state.films));
  if (!prefersReducedMotion()) {
    $("disc").animate({ transform: ["rotate(50deg)", "rotate(0deg)"], opacity: [0, 1] }, { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  $("live").textContent = "Neue Filme liegen auf dem Rad.";
});
$("seen-clear").addEventListener("click", forgetSeen);
$("result-close").addEventListener("click", poster.close);
$("result").addEventListener("close", () => $("spin").focus({ preventScroll: true }));
$("share").addEventListener("click", share);
$("again").addEventListener("click", () => {
  poster.close();
  spin();
});
$("mark-seen").addEventListener("click", async () => {
  if (state.busy) return;
  const { tmdbId } = state.shown;
  poster.close();
  markSeen(tmdbId);
  putOnWheel(replaceFilm(state.films, tmdbId, pool()));
  await wait(350);
  spin();
});

start();
