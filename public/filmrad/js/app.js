import { CATEGORIES, DECK_SIZE, MIN_CARDS } from "./config.js";
import { CsvError, readWatched } from "./csv-import.js";
import { loadCategory } from "./data.js";
import { createDeck } from "./deck.js";
import { createPosterView, el, preloadPoster, shorten } from "./poster.js";
import { drawFilms, fillSlots, randomInt, replaceFilm, withoutSeen } from "./selection.js";
import { clearSeen, markSeen, saveWatched, seenIds, watchedEntries } from "./storage.js";
import { createMatcher, toEntries } from "./title-match.js";

const $ = (id) => document.getElementById(id);
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const prefersReducedMotion = () => motionQuery.matches;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const state = { category: CATEGORIES[0].id, all: [], films: [], slots: [], shown: null, busy: false, showSeen: false, request: 0 };

const poster = createPosterView({
  dialog: $("result"), light: $("result-light"), scroll: $("result-scroll"), body: $("result-body"),
});
const deck = createDeck({
  view: $("view"), deck: $("deck"), prefersReducedMotion,
  onTop: (slot) => { $("marquee").textContent = state.slots[slot] ? shorten(state.slots[slot].title) : ""; },
  onSwipe: (direction) => draw({ swiped: direction }),
});

let isWatched = createMatcher(watchedEntries());
const unseen = () => withoutSeen(state.all, seenIds(), isWatched);
const pool = () => (state.showSeen ? state.all : unseen());
const countFilms = (n) => `${n.toLocaleString("de-DE")} ${n === 1 ? "Film" : "Filme"}`;

function setBusy(busy) {
  state.busy = busy;
  $("chips").disabled = busy;
  $("shuffle").disabled = busy || !state.films.length;
  // Nicht "disabled", sonst verliert die Tastatur beim Mischen den Fokus
  $("draw").setAttribute("aria-disabled", String(busy || !state.films.length));
  for (const id of ["seen-toggle", "seen-clear", "csv", "csv-clear"]) $(id).disabled = busy;
}

function showEmpty(text, label, action) {
  $("empty").hidden = false;
  $("empty-text").textContent = text;
  $("empty-action").textContent = label;
  $("empty-action").onclick = action;
}

function putOnDeck(films) {
  state.films = films;
  state.slots = fillSlots(films, MIN_CARDS);
  deck.setFilms(state.slots);
  $("view").classList.toggle("is-empty", !films.length);
  $("empty").hidden = true;
  $("films").replaceChildren(...films.map((film) => {
    const item = el("li");
    item.append(el("span", "", film.title), " ", el("small", "", film.year));
    return item;
  }));
  $("list-title").textContent = films.length === 1 ? "Ein Film im Stapel" : `${films.length} Filme im Stapel`;
  if (!films.length) {
    $("marquee").textContent = "";
    if (state.all.length) showEmpty("Hier hast du schon alles gesehen.", "Trotzdem zeigen", toggleSeen);
    else showEmpty("In dieser Kategorie gibt es gerade keine Filme.", "Bestbewertet zeigen", () => {
      document.querySelector(`input[value="${CATEGORIES[0].id}"]`).checked = true;
      selectCategory(CATEGORIES[0].id);
    });
  }
  updateSeen();
  setBusy(state.busy);
}

function updateSeen() {
  const hidden = state.all.length - unseen().length;
  $("seen").hidden = hidden === 0;
  $("seen-text").textContent = `${countFilms(hidden)} aus dieser Kategorie kennst du schon${state.showSeen ? "." : ", ausgeblendet."}`;
  $("seen-toggle").textContent = state.showSeen ? "Ausblenden" : "Trotzdem zeigen";

  const [marked, imported] = [seenIds().size, watchedEntries().length];
  $("marked").hidden = marked === 0;
  $("marked-text").textContent = `Hier gemerkt: ${countFilms(marked)}`;
  $("imported").hidden = imported === 0;
  $("imported-text").textContent = `Aus Letterboxd: ${countFilms(imported)}`;
}

const redeal = () => putOnDeck(drawFilms(pool(), DECK_SIZE));

function toggleSeen() {
  if (state.busy) return;
  state.showSeen = !state.showSeen;
  redeal();
  $("draw").focus({ preventScroll: true });
}

function setWatched(films) {
  const saved = saveWatched(toEntries(films));
  isWatched = createMatcher(watchedEntries());
  state.showSeen = false;
  redeal();
  return saved;
}

async function importCsv() {
  const [file] = $("csv").files;
  if (!file) return;
  const note = $("csv-note");
  note.classList.remove("is-error");
  note.textContent = "Wird gelesen …";
  try {
    if (file.size > 10_000_000) throw new CsvError("Die Datei ist zu groß für eine watched.csv.");
    const films = readWatched(await file.text());
    if (state.busy) return; // inzwischen wurde ein Film gezogen
    const saved = setWatched(films);
    const hidden = state.all.filter(isWatched).length;
    note.textContent = `${countFilms(films.length)} gelesen, ${hidden} davon in dieser Kategorie ausgeblendet.${saved ? "" : " Dein Browser speichert die Liste nicht, sie gilt nur für diesen Besuch."}`;
  } catch (error) {
    if (!(error instanceof CsvError)) console.error(error);
    note.classList.add("is-error");
    note.textContent = error instanceof CsvError ? error.message : "Die Datei konnte nicht gelesen werden.";
  } finally {
    $("csv").value = ""; // dieselbe Datei darf noch einmal gewählt werden
  }
}

async function selectCategory(id) {
  const request = ++state.request;
  state.category = id;
  try {
    const films = await loadCategory(id);
    if (request !== state.request) return; // inzwischen wurde etwas anderes gewählt
    state.all = films;
    putOnDeck(drawFilms(pool(), DECK_SIZE));
  } catch (error) {
    if (request !== state.request) return;
    console.error(error);
    state.all = [];
    putOnDeck([]);
    showEmpty("Die Filme konnten nicht geladen werden.", "Nochmal versuchen", () => selectCategory(id));
  }
}

async function draw({ swiped = 0 } = {}) {
  if (state.busy || !state.films.length) return;
  setBusy(true);
  try {
    $("live").textContent = "Der Stapel wird gemischt.";
    // Jeder Film liegt gleich oft im Stapel, also ist jede Karte fair.
    const slot = randomInt(state.slots.length);
    const film = state.slots[slot];
    const loaded = preloadPoster(film);
    await deck.play(slot, { swiped, duration: 3900 + randomInt(700) });
    $("live").textContent = `Es läuft: ${film.title}, ${film.year}.`;
    $("view").classList.add("is-landed");
    navigator.vibrate?.(30);
    await Promise.all([wait(prefersReducedMotion() ? 250 : 650), Promise.race([loaded, wait(2500)])]);
    openPoster(film, deck.cardAt(slot).getBoundingClientRect());
  } finally {
    $("view").classList.remove("is-landed");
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

$("draw").addEventListener("click", () => draw());
$("shuffle").addEventListener("click", () => {
  if (state.busy) return;
  putOnDeck(drawFilms(pool(), DECK_SIZE, state.films));
  if (!prefersReducedMotion()) {
    $("deck").animate({ transform: ["translateX(-60%) rotate(-14deg)", "none"], opacity: [0, 1] }, { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  $("live").textContent = "Neue Filme liegen im Stapel.";
});
$("seen-toggle").addEventListener("click", toggleSeen);
$("seen-clear").addEventListener("click", () => {
  if (state.busy) return;
  clearSeen();
  redeal();
  $("csv-note").textContent = "Gemerkte Filme gelöscht.";
});
$("csv").addEventListener("change", importCsv);
$("csv-clear").addEventListener("click", () => {
  if (state.busy) return;
  setWatched([]);
  $("csv-note").classList.remove("is-error");
  $("csv-note").textContent = "Letterboxd-Liste gelöscht.";
});
$("result-close").addEventListener("click", poster.close);
$("result").addEventListener("close", () => $("draw").focus({ preventScroll: true }));
$("share").addEventListener("click", share);
$("again").addEventListener("click", () => {
  poster.close();
  draw();
});
$("mark-seen").addEventListener("click", async () => {
  if (state.busy) return;
  const { tmdbId } = state.shown;
  poster.close();
  markSeen(tmdbId);
  putOnDeck(replaceFilm(state.films, tmdbId, pool()));
  await wait(350);
  draw();
});

start();
