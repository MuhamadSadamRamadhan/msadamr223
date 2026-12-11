const find = (selector) => document.querySelector(selector);
const paths = {
  light: "M8 3h8l-1 7-2 3v8h-2v-8l-2-3zM9 7h6",
  fire: "M8 8h7l1 3v9H7v-9zM10 8V5h4M12 5V3l6 1M16 7l3 3",
  liquid: "M12 2s-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13z",
  container: "M5 6h14l-1 15H6zM4 6h16M9 3h6",
  sign: "M7 3h10l4 4v6l-4 4H7l-4-4V7zM12 17v5",
  device: "M6 5h12v14H6zM9 8h6M9 12h2M9 16h6",
};
function equipment(panel) {
  const deck = panel.closest("section").querySelector(".equipment-deck");
  if (!deck) return;
  deck.replaceChildren();
  const rows = panel.querySelectorAll("table tbody tr");
  for (const row of rows) {
    const [item, quantity] = row.cells;
    if (!quantity) continue;
    const name = item.textContent.trim();
    const symbol = /APAR/i.test(name)
      ? "fire"
      : /tong|drum/i.test(name)
        ? "container"
        : /chemical|shower/i.test(name)
          ? "liquid"
          : /light|senter/i.test(name)
            ? "light"
            : /sign/i.test(name)
              ? "sign"
              : "device";
    const card = document.createElement("article");
    card.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="' +
      paths[symbol] +
      '"></path></svg><strong></strong><small></small>';
    card.querySelector("strong").textContent = name;
    card.querySelector("small").textContent =
      "Standar · " + quantity.textContent.trim();
    if (panel.closest("#spill-kit")) {
      const actual = row.cells[2].textContent.trim();
      const result = row.querySelector(".spill-result").textContent.trim();
      card.querySelector("small").textContent += " · Aktual " + actual + " · " + result;
    }
    deck.append(card);
  }
}
export function fields() {
  for (const select of document.querySelectorAll(".explorer select")) {
    select.addEventListener("change", () => {
      const panel = document.getElementById(select.value);
      if (!panel) {
        select.closest(".explorer").querySelector(".equipment-deck")?.replaceChildren();
        return;
      }
      for (const other of select
        .closest("section")
        .querySelectorAll("details[id]"))
        other.open = panel === other;
      equipment(panel);
    });
  }
  const area = find("#select-sterilisasi"),
    vehicle = find("#vehicle"),
    note = find(".vehicle-note");
  function routeNote() {
    const showVehicle = Boolean(area.value) && area.value !== "sterilisasi-lokasi-1";
    find("#vehicle-scheme").hidden = area.value === "sterilisasi-lokasi-1";
    vehicle.closest("label").hidden = !showVehicle;
    note.hidden = !showVehicle;
    if (!showVehicle) {
      note.textContent = "";
      return;
    }
    const panel = document.getElementById(area.value);
    const source = Array.from(panel.querySelectorAll(".detail-body > p"))
      .map((el) => el.textContent.replace(/\s+/g, " ").trim())
      .find((text) => text.toLowerCase().includes(vehicle.value));
    note.textContent =
      source ||
      "Rincian jalur " +
        vehicle.value +
        " untuk area ini belum tersedia pada sumber.";
  }
  area.addEventListener("change", routeNote);
  vehicle.addEventListener("change", routeNote);
  routeNote();
  const strip = find(".story-strip"),
    back = find("#story-back"),
    next = find("#story-next");
  const cards = Array.from(strip.children);
  function index() {
    return cards.reduce(
      (best, card, i) =>
        Math.abs(card.offsetLeft - cards[0].offsetLeft - strip.scrollLeft) <
        Math.abs(
          cards[best].offsetLeft - cards[0].offsetLeft - strip.scrollLeft,
        )
          ? i
          : best,
      0,
    );
  }
  function sync() {
    const i = index();
    strip.parentElement.style.setProperty(
      "--strip-progress",
      String(
        Math.min(1, (strip.scrollLeft + strip.clientWidth) / strip.scrollWidth),
      ),
    );
    find("#story-count").value = i + 1 + " / " + cards.length;
    back.disabled = strip.scrollLeft < 2;
    next.disabled =
      strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 3;
  }
  function scroll(dir) {
    const target =
      cards[Math.max(0, Math.min(cards.length - 1, index() + dir))];
    strip.scrollTo({
      left: target.offsetLeft - cards[0].offsetLeft,
      behavior:
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.mode === "executive"
          ? "instant"
          : "smooth",
    });
  }
  let drag;
  strip.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button === 0)
      drag = { x: event.clientX, left: strip.scrollLeft, active: false };
  });
  strip.addEventListener("pointermove", (event) => {
    if (!drag || event.buttons !== 1) return;
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) > 5 && !drag.active) {
      drag.active = true;
      strip.setPointerCapture(event.pointerId);
      strip.style.scrollSnapType = "none";
    }
    if (drag.active) strip.scrollLeft = drag.left - delta;
  });
  strip.addEventListener("dragstart", (event) => event.preventDefault());
  strip.addEventListener("pointerup", () => {
    if (drag?.active) {
      strip.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          e.stopPropagation();
        },
        { capture: true, once: true },
      );
    }
    drag = null;
    strip.style.removeProperty("scroll-snap-type");
  });
  strip.addEventListener("pointercancel", () => {
    drag = null;
    strip.style.removeProperty("scroll-snap-type");
  });
  back.onclick = () => scroll(-1);
  next.onclick = () => scroll(1);
  strip.addEventListener("scroll", sync, { passive: true });
  sync();
}
