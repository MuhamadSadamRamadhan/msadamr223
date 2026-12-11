import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { animate } from "motion/mini";
import { animatedFigures } from "./story.js";
import { fields } from "./field.js";
import { dashboard } from "./charts.js";

gsap.registerPlugin(ScrollTrigger);
const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width: 800px)");
const compact = () => reduce.matches || root.dataset.mode === "executive";
const mode = $("#mode");
const viewer = $("#viewer");
const boot = $("#boot");
const storage = {
  read(store, key) {
    try {
      return window[store].getItem(key);
    } catch {
      return null;
    }
  },
  write(store, key, value) {
    try {
      window[store].setItem(key, value);
    } catch {}
  },
};
root.dataset.mode =
  storage.read("localStorage", "hsse-mode") === "executive"
    ? "executive"
    : "cinematic";
let lenis, scenes;
let bootTimeline, bootTimer, modalMotion;
let restoreFieldPhoto = () => {};
let restoreFigures = () => {};
const tick = (seconds) => lenis?.raf(seconds * 1000);
const hero = $("#beranda");
const craneIntro = $("#crane-intro");
function craneAnimation() {
  if (!craneIntro || compact()) return;
  const pin = craneIntro.querySelector(".crane-pin");
  const kicker = craneIntro.querySelector(".crane-kicker");
  const title = craneIntro.querySelector(".crane-title");
  const sub = craneIntro.querySelector(".crane-sub");
  const hint = craneIntro.querySelector(".crane-scroll-hint");
  const imgFar = craneIntro.querySelector(".crane-img--far");
  const imgNear = craneIntro.querySelector(".crane-img--near");
  const curtain = craneIntro.querySelector(".crane-curtain");
  const overlay = craneIntro.querySelector(".crane-overlay");
  gsap.to([kicker, title, sub], {
    opacity: 1,
    y: 0,
    duration: 0.9,
    stagger: 0.15,
    ease: "power2.out",
    delay: 0.3,
  });
  gsap.to(hint, { opacity: 1, delay: 1.4, duration: 0.6 });
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: craneIntro,
      start: "top top",
      end: "bottom top",
      scrub: 0.6,
      pin: false,
    },
  });
  tl.to(imgFar, { scale: 1.2, opacity: 0.3, ease: "none" }, 0)
    .to(imgNear, { scale: 1.12, ease: "none" }, 0)
    .to(kicker, { y: -40, opacity: 0, ease: "none" }, 0)
    .to(title, { y: -60, opacity: 0, ease: "none" }, 0.05)
    .to(sub, { y: -40, opacity: 0, ease: "none" }, 0.1)
    .to(hint, { opacity: 0, duration: 0.15 }, 0)
    .to(overlay, { opacity: 0.95, ease: "none" }, 0.5)
    .fromTo(curtain, { height: "0%" }, { height: "100%", ease: "power1.in" }, 0.65);
}
function dismissBoot() {
  clearTimeout(bootTimer);
  bootTimeline?.kill();
  boot.hidden = true;
}
function opening() {
  if (
    location.hash ||
    compact() ||
    storage.read("sessionStorage", "hsse-intro")
  )
    return;
  storage.write("sessionStorage", "hsse-intro", "1");
  boot.hidden = false;
  const craneImg = $(".crane-img--near");
  const assets = [craneImg, $(".opening-image"), ...all(".mast .logos img")].filter(Boolean);
  const progress = boot.querySelector("progress");
  boot.querySelector("button").onclick = dismissBoot;
  bootTimer = setTimeout(dismissBoot, 1600);
  Promise.allSettled(
    assets.map(async (image) => {
      await image.decode();
      progress.value++;
    }),
  ).then(() => {
    if (!boot.hidden)
      bootTimeline = gsap
        .timeline({ onComplete: dismissBoot })
        .fromTo(
          boot.querySelector("strong"),
          { y: 8, opacity: 0.6 },
          { y: 0, opacity: 1, duration: 0.25 },
        )
        .to(boot, {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.36,
          ease: "power2.inOut",
        });
  });
}
function stopMotion() {
  scenes?.revert();
  scenes = null;
  restoreFigures();
  restoreFieldPhoto();
  restoreFieldPhoto = () => {};
  gsap.ticker.remove(tick);
  lenis?.destroy();
  lenis = null;
  modalMotion?.cancel();
}
function configure() {
  stopMotion();
  const executive = root.dataset.mode === "executive";
  mode.setAttribute("aria-pressed", String(executive));
  if (compact()) {
    dismissBoot();
    root.dataset.gallery = "masonry";
  } else {
    lenis = new Lenis({
      autoRaf: false,
      anchors: false,
      smoothWheel: true,
      prevent: (el) =>
        !!el.closest("dialog,.menu-list,.story-strip,.table-scroll"),
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    scenes = gsap.context(() => {
      craneAnimation();
      restoreFigures = animatedFigures();
      if (desktop.matches) {
        gsap.to(".opening-text", {
          y: 28,
          ease: "none",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 0.55,
          },
        });
        gsap.to(".team-carousel", {
          yPercent: 3,
          ease: "none",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 0.65,
          },
        });
        const story = $(".story-sequence"),
          strip = $(".story-strip");
        // Vertical travel advances the photo sequence. Direct swipe and arrows remain available when stationary.
        ScrollTrigger.create({
          trigger: story,
          start: "center center",
          end: "+=65%",
          pin: story,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (self.isActive)
              strip.scrollLeft =
                self.progress * (strip.scrollWidth - strip.clientWidth);
          },
        });
        const portal = $("#portal");
        const gateway = gsap.timeline({
          scrollTrigger: {
            trigger: portal,
            start: "top top",
            end: "+=58%",
            scrub: 0.6,
            pin: portal.firstElementChild,
            onUpdate: (self) =>
              (portal.dataset.gpProgress = self.progress.toFixed(3)),
          },
        });
        gateway
          .to("#gateway-mask", { opacity: 1, duration: 0.18 }, 0.55)
          .to(
            "#gateway-mask",
            {
              scale: 3.2,
              opacity: 0,
              transformOrigin: "49% 51%",
              duration: 0.5,
              ease: "power2.in",
            },
            0.62,
          )
          .to(".portal-inner", { opacity: 0.15, duration: 0.3 }, 0.55);
        const still = $(".mwt-photo img"),
          photoLink = still.parentElement,
          caption = $(".mwt-photo figcaption");
        const original = {
          src: still.src,
          srcset: still.srcset,
          href: photoLink.href,
          alt: still.alt,
        };
        function showStill(topic) {
          const src = topic?.dataset.still || original.src,
            alt = topic?.dataset.description || original.alt;
          still.srcset = topic ? "" : original.srcset;
          still.src = src;
          still.alt = alt;
          photoLink.href = topic ? src : original.href;
          photoLink.setAttribute("aria-label", "Perbesar foto: " + alt);
          caption.textContent = alt;
        }
        restoreFieldPhoto = () => showStill(null);
        all("#mwt [data-still]").forEach((topic, i, topics) =>
          ScrollTrigger.create({
            trigger: topic,
            start: "top 58%",
            onEnter: () => showStill(topic),
            onLeaveBack: () => showStill(topics[i - 1]),
          }),
        );
        gateway
          .to(
            ".portal-title h2",
            { scale: 1.55, transformOrigin: "left center", ease: "none" },
            0,
          )
          .to(
            "[data-gp-pin]",
            {
              backgroundColor: "#2e6f73",
              backgroundBlendMode: "soft-light",
              ease: "none",
            },
            0,
          );
        gsap.fromTo(
          "#tim figure",
          { scale: 0.96 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: "#tim",
              start: "top bottom",
              end: "center center",
              scrub: 0.7,
            },
          },
        );
      }

      gsap.from(".opening-text > *", {
        y: 14,
        opacity: 0.4,
        duration: 0.68,
        stagger: 0.06,
        clearProps: "transform,opacity",
      });
    });
  }
  document.dispatchEvent(
    new CustomEvent("hsse-mode", { detail: { compact: compact() } }),
  );
  updateGalleryButton();
  ScrollTrigger.refresh();
}
function toggleMode() {
  const section = all("main>section").find(
    (el) => el.getBoundingClientRect().bottom > 90,
  );
  const oldTop = section?.getBoundingClientRect().top;
  root.dataset.mode =
    root.dataset.mode === "executive" ? "cinematic" : "executive";
  storage.write("localStorage", "hsse-mode", root.dataset.mode);
  configure();
  if (section)
    window.scrollBy({
      top: section.getBoundingClientRect().top - oldTop,
      behavior: "instant",
    });
}
function openPanel(panel, scroll = true) {
  if (!panel) return;
  panel.open = true;
  if (scroll) panel.scrollIntoView({ block: "start", behavior: "instant" });
}
all(".explorer select").forEach((select) =>
  select.addEventListener("change", () =>
    openPanel(document.getElementById(select.value), false),
  ),
);
all(".distribution a").forEach((link) =>
  link.addEventListener("click", () => openPanel($(link.hash), false)),
);
function activatePanelHash() {
  const el = document.getElementById(location.hash.slice(1));
  if (el?.matches("details[id]")) openPanel(el);
}
addEventListener("hashchange", activatePanelHash);
const galleryButton = $("#gallery-view");
function updateGalleryButton() {
  galleryButton.disabled = compact();
  galleryButton.setAttribute(
    "aria-pressed",
    String(root.dataset.gallery === "space" && !compact()),
  );
}
galleryButton.onclick = () => {
  root.dataset.gallery = root.dataset.gallery === "space" ? "masonry" : "space";
  updateGalleryButton();
  ScrollTrigger.refresh();
};
let touchX, touchY;
viewer.addEventListener(
  "touchstart",
  (e) => {
    touchX = e.changedTouches[0].clientX;
    touchY = e.changedTouches[0].clientY;
  },
  { passive: true },
);
viewer.addEventListener(
  "touchend",
  (e) => {
    const dx = e.changedTouches[0].clientX - touchX,
      dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy))
      $(dx < 0 ? "#next" : "#prev").click();
  },
  { passive: true },
);
const modalObserver = new MutationObserver(() => {
  if (viewer.open) {
    lenis?.stop();
    if (!compact())
      modalMotion = animate(
        "#viewer-img",
        { opacity: [0.45, 1] },
        { duration: 0.24 },
      );
  } else {
    modalMotion?.cancel();
    lenis?.start();
  }
});
modalObserver.observe(viewer, { attributes: true, attributeFilter: ["open"] });
let refreshTimer;
document.addEventListener(
  "toggle",
  (event) => {
    if (event.target.matches("main details")) {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 100);
    }
  },
  true,
);
const sections = all("main>section[id]");
const mast = $(".mast");
const navLinks = all(".mast nav > a,.menu-list a");
let previousSection;

function updateNavigation() {
  const threshold = mast.offsetHeight + 20;
  const progress=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const active =
    sections
      .filter((el) => el.getBoundingClientRect().top <= threshold)
      .at(-1) || sections[0];
  mast.style.setProperty("--page-progress", progress.toFixed(5));
  if(previousSection===active)return;
  previousSection=active;
  const project = active.matches(".chapter");
  const label = project
    ? active.querySelector("h2").textContent
    : "Daftar Project";
  if ($("#menu-label").textContent !== label)
    $("#menu-label").textContent = label;
  $(".menu summary").setAttribute(
    "aria-label",
    project ? "Daftar Project · " + label : "Daftar Project",
  );
  const group = ["beranda", "crane-intro", "galeri", "tim"].includes(active.id)
    ? (active.id === "crane-intro" ? "beranda" : active.id)
    : "indeks";
  for (const link of navLinks) {
    const current =
      link.hash === "#" + (link.closest(".menu-list") ? active.id : group);
    if (current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }

}
let navPending = false;
function requestNav() {
  if (!navPending) {
    navPending = true;
    requestAnimationFrame(() => {
      navPending = false;
      updateNavigation();
    });
  }
}
addEventListener("scroll", requestNav, { passive: true });
addEventListener("resize", requestNav);
mode.onclick = toggleMode;
reduce.addEventListener("change", configure);
desktop.addEventListener("change", configure);
dashboard();
fields();
configure();
opening();
activatePanelHash();
updateNavigation();
document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener("pagehide", () => {
  clearTimeout(refreshTimer);
  dismissBoot();
  stopMotion();
});
addEventListener("pageshow", (e) => {
  if (e.persisted) configure();
});
