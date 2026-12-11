// Anchor links, tables and native disclosure panels work without JavaScript.
const menu = document.querySelector(".menu");
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target) || event.target.closest(".menu-list a"))
    menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
const viewer = document.querySelector("#viewer");
const image = document.querySelector("#viewer-img");
const caption = document.querySelector("#viewer-caption");
const count = document.querySelector("#viewer-count");
let photos = [];
let current = 0;
function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const link = photos[current];
  image.src = link.href;
  image.alt = link.querySelector("img")?.alt || link.getAttribute("aria-label") || "Denah area";
  caption.textContent = image.alt;
  count.textContent = current + 1 + " / " + photos.length;
  for (const id of ["prev", "next"])
    document.getElementById(id).disabled = photos.length < 2;
}
document.addEventListener("click", (event) => {
  const photo = event.target.closest(".photo-link");
  if (!photo || !viewer.showModal || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  photos = [
    ...(photo.closest(".album") || photo.closest("section")).querySelectorAll(
      ".photo-link",
    ),
  ];
  showPhoto(photos.indexOf(photo));
  viewer.showModal();
});
document
  .querySelector("#close-viewer")
  .addEventListener("click", () => viewer.close());
document
  .querySelector("#prev")
  .addEventListener("click", () => showPhoto(current - 1));
document
  .querySelector("#next")
  .addEventListener("click", () => showPhoto(current + 1));
viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showPhoto(current - 1);
  if (event.key === "ArrowRight") showPhoto(current + 1);
});

// Retry from the original local file if a responsive preview fails.
document.addEventListener("error", event => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || img.dataset.retried) return;
  const original = img.closest(".photo-link")?.href;
  if (!original || new URL(original).origin !== location.origin || img.currentSrc === original) return;
  img.dataset.retried = "true";
  img.removeAttribute("srcset");
  img.src = original;
}, true);
