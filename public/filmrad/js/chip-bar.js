// Genre-Leiste: Auf schmalen Displays scrollt sie seitlich. Weiche Ränder
// zeigen, wo es weitergeht, und das Mausrad funktioniert auch.

export function setupChipBar(bar, prefersReducedMotion) {
  const room = () => bar.scrollWidth - bar.clientWidth;

  const updateEdges = () => {
    bar.classList.toggle("more-left", bar.scrollLeft > 4);
    bar.classList.toggle("more-right", bar.scrollLeft < room() - 4);
  };
  bar.addEventListener("scroll", updateEdges, { passive: true });
  new ResizeObserver(updateEdges).observe(bar);

  bar.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return; // Touchpad scrollt selbst
    const atEnd = event.deltaY > 0 ? bar.scrollLeft >= room() - 1 : bar.scrollLeft <= 0;
    if (atEnd) return; // dann scrollt wie gewohnt die Seite
    event.preventDefault();
    bar.scrollLeft += event.deltaY;
  }, { passive: false });

  /** Rückt das gewählte Genre samt Nachbarn ins Bild. */
  function reveal(smooth = true) {
    const chip = bar.querySelector("input:checked")?.parentElement;
    if (!chip) return;
    const left = chip.offsetLeft - (bar.clientWidth - chip.offsetWidth) / 2;
    bar.scrollTo({ left, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    updateEdges();
  }
  return { reveal };
}
