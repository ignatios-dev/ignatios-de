// Plakat-Ansicht: baut Stapelkarten, Ersatzplakate und das große Ergebnis.
// Alle Filmtexte laufen über textContent.

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Dunkelt die Posterfarbe ab, bis helle Schrift gut lesbar ist (Kontrast 8:1).
 * Der Farbton bleibt, es wirkt wie das Poster bei gedimmtem Saallicht.
 */
export function dimmed(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color ?? "")) return "#2a2f3a";
  let channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const hex = () => `#${channels.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
  while (luminance(hex()) > 0.075) channels = channels.map((c) => c * 0.94);
  return hex();
}

/** Schriftgröße in Prozent der Plakatbreite, damit Titel jeder Länge hineinpassen. */
function titleSize(title) {
  const glyph = 0.42;
  const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
  return Math.min(84 / (longest * glyph), Math.sqrt((84 * 84) / (title.length * glyph)), 34);
}

function textPoster(film) {
  const node = el("div", "text-poster");
  node.style.setProperty("--film", dimmed(film.color));
  const title = el("span", "text-poster-title", film.title);
  title.style.setProperty("--size", titleSize(film.title).toFixed(2));
  node.append(title, el("span", "text-poster-meta", [film.directors?.[0], film.year].filter(Boolean).join(" · ")));
  return node;
}

function image(src, alt, onError) {
  const img = el("img");
  img.alt = alt;
  img.draggable = false;
  img.decoding = "async";
  img.addEventListener("error", onError, { once: true });
  img.src = src;
  return img;
}

export function createTile(film) {
  const tile = el("div", "tile");
  if (film.poster) tile.append(image(film.posterThumb ?? film.poster, "", () => tile.replaceChildren(textPoster(film))));
  else tile.append(textPoster(film));
  return tile;
}

/** Tauscht die kleine Vorschau gegen das scharfe Poster, sobald es geladen ist. */
export async function sharpenTile(tile, film) {
  const img = tile.querySelector("img");
  if (!img || !film.poster || img.src === film.poster) return;
  const large = new Image();
  large.src = film.poster;
  try {
    await large.decode();
    img.src = film.poster;
  } catch {
    // Die Vorschau bleibt stehen
  }
}

/** Lädt das große Poster vor. Wartet nie länger als `timeout`. */
export function preloadPoster(film, timeout = 8000) {
  if (!film.poster) return Promise.resolve();
  const img = new Image();
  img.src = film.poster;
  return Promise.race([img.decode().catch(() => {}), new Promise((done) => setTimeout(done, timeout))]);
}

function creditLine(film) {
  const credits = el("p", "billing");
  const add = (role, names) => {
    if (!names?.length) return;
    credits.append(el("span", "billing-role", role), " ");
    names.forEach((name) => credits.append(el("span", "billing-name", name), " "));
  };
  add("ein Film von", film.directors);
  add("mit", film.cast);
  return credits;
}

export function createPosterView({ dialog, light, scroll, body }) {
  function render(film) {
    dialog.style.setProperty("--film", dimmed(film.color));
    const figure = el("figure", "poster");
    if (film.poster) {
      const img = image(film.poster, `Filmplakat: ${film.title}`, () => {
        figure.style.aspectRatio = "";
        figure.replaceChildren(textPoster(film));
      });
      // Rahmen ans echte Format anpassen: unbeschnitten und ohne Streifen
      const fit = () => {
        if (img.naturalWidth) figure.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
      };
      if (img.complete) fit();
      else img.addEventListener("load", fit, { once: true });
      figure.append(img);
    } else {
      figure.append(textPoster(film));
    }

    const text = el("div", "result-text");
    if (film.sample) text.append(el("p", "sample-badge", "Beispielfilm, frei erfunden"));
    const title = el("h2", "result-title", film.title);
    title.id = "result-title";
    title.tabIndex = -1;
    text.append(title);
    if (film.originalTitle && film.originalTitle !== film.title) text.append(el("p", "original", film.originalTitle));
    if (film.tagline) text.append(el("p", "tagline", film.tagline));

    const meta = el("ul", "meta");
    const facts = [film.year, film.runtime && `${film.runtime} Min.`, film.fsk != null && `FSK ${film.fsk}`, film.genres?.join(", ")];
    facts.filter(Boolean).forEach((fact) => meta.append(el("li", "", String(fact))));
    text.append(meta);

    if (film.voteAverage) {
      const score = film.voteAverage.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const rating = el("p", "rating");
      rating.append(el("strong", "", score), " von 10");
      text.append(rating);
    }
    if (film.overview) text.append(el("p", "overview", film.overview));
    text.append(creditLine(film));
    body.replaceChildren(figure, text);
    return { figure, title };
  }

  /** Zeigt den Film. Mit `origin` wächst das Plakat aus der Karte im Stapel. */
  function open(film, { origin = null, reducedMotion = false } = {}) {
    const { figure, title } = render(film);
    dialog.classList.toggle("is-revealing", !reducedMotion);
    dialog.showModal();
    scroll.scrollTop = 0;
    title.focus({ preventScroll: true });

    if (reducedMotion) {
      dialog.animate({ opacity: [0, 1] }, { duration: 200 });
      return;
    }
    const target = figure.getBoundingClientRect();
    const start = origin ?? target;
    const x = start.left + start.width / 2;
    const y = start.top + start.height / 2;
    light.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(150vmax at ${x}px ${y}px)`] },
      { duration: 900, easing: "cubic-bezier(.6,0,.2,1)", fill: "backwards" },
    );
    const dx = x - (target.left + target.width / 2);
    const dy = y - (target.top + target.height / 2);
    const scale = start.width / target.width;
    figure.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        { transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) scale(${scale * 0.93})`, offset: 0.2, easing: "cubic-bezier(.3,0,.1,1)" },
        { transform: "none" },
      ],
      { duration: 1050, fill: "backwards" },
    );
  }

  return { open, close: () => dialog.close(), isOpen: () => dialog.open };
}
