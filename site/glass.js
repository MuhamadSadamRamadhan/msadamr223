// Two team photos can be browsed manually, even with reduced motion enabled.
const carousel = document.querySelector(".team-carousel");
const slides = [...carousel.querySelectorAll(".cover-slide")];
const track = carousel.querySelector(".slide-track");
const controls = carousel.querySelector(".slide-controls");
const play = controls.querySelector(".slide-play");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let slideIndex = 0;
let playing = !motionPreference.matches;
let onScreen = true;
let timer;

function scheduleNext() {
  clearTimeout(timer);
  const focusedPhoto = slides.some((slide) => slide === document.activeElement);
  if (
    playing &&
    document.documentElement.dataset.mode !== "executive" && !motionPreference.matches &&
    onScreen &&
    !document.hidden &&
    !viewer.open &&
    !focusedPhoto
  ) {
    timer = setTimeout(() => switchSlide(slideIndex + 1), 5500);
  }
}

function switchSlide(index) {
  slideIndex = (index + slides.length) % slides.length;
  track.style.setProperty("--slide-x", -100 * slideIndex + "%");
  slides.forEach((slide, i) => {
    slide.inert = i !== slideIndex;
    if (i === slideIndex || i === (slideIndex + 1) % slides.length)
      slide.querySelector("img").loading = "eager";
    if (slide.inert) slide.setAttribute("aria-hidden", "true");
    else slide.removeAttribute("aria-hidden");
  });
  controls.querySelector(".slide-count").textContent =
    slideIndex + 1 + " / " + slides.length;
  scheduleNext();
}

function setPlaying(value) {
  playing = value;
  play.textContent = playing ? "Jeda" : "Putar";
  play.setAttribute(
    "aria-label",
    playing ? "Jeda pergantian foto" : "Putar foto otomatis",
  );
  scheduleNext();
}

for (const [selector, direction] of [
  [".slide-prev", -1],
  [".slide-next", 1],
]) {
  controls.querySelector(selector).addEventListener("click", () => {
    setPlaying(false);
    switchSlide(slideIndex + direction);
  });
}
play.addEventListener("click", () => setPlaying(!playing));
motionPreference.addEventListener("change", () =>
  setPlaying(!motionPreference.matches),
);
carousel.addEventListener("focusin", scheduleNext);
carousel.addEventListener("focusout", () =>
  requestAnimationFrame(scheduleNext),
);
document.addEventListener("visibilitychange", scheduleNext);
new MutationObserver(scheduleNext).observe(viewer, {
  attributes: true,
  attributeFilter: ["open"],
});
controls.hidden = false;
setPlaying(playing);

if ("IntersectionObserver" in window) {
  const carouselObserver = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      scheduleNext();
    },
    { threshold: 0.1 },
  );
  carouselObserver.observe(carousel);
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("glass-enter");
          reveal.unobserve(entry.target);
        }
    },
    { threshold: 0.1 },
  );
  document
    .querySelectorAll(
      ".index-head,.index-link,.chapter-head,.close-layout figure",
    )
    .forEach((el) => reveal.observe(el));
}

const directory = document.querySelector(".index-grid");
const pointerEffects = matchMedia(
  "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
);
directory.addEventListener("pointermove", (event) => {
  if (!pointerEffects.matches) return;
  const card = event.target.closest(".index-link");
  if (!card) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--glint-x", event.clientX - rect.left + "px");
  card.style.setProperty("--glint-y", event.clientY - rect.top + "px");
});

document.addEventListener("hsse-mode",event => {play.disabled=event.detail.compact;setPlaying(!event.detail.compact);});
addEventListener("pagehide",()=>clearTimeout(timer));
addEventListener("pageshow",scheduleNext);
