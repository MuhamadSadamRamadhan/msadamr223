if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("reveal-now");
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.13 },
  );
  document
    .querySelectorAll(".feature")
    .forEach((feature) => observer.observe(feature));
}

const tabBar = document.querySelector(".tabs");
const tabs = [...tabBar.querySelectorAll("a")];
tabBar.setAttribute("role", "tablist");
function selectAlbum(id) {
  for (const tab of tabs) {
    const panel = document.querySelector(tab.hash);
    const chosen = id === panel.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(chosen));
    tab.setAttribute("aria-controls", panel.id);
    tab.tabIndex = chosen ? 0 : -1;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.hidden = !chosen;
    if (chosen) {
      for (const img of [...panel.querySelectorAll("img")].slice(0, 3))
        img.loading = "eager";
    }
    panel.classList.toggle("arrive", chosen);
  }
}
function activateHash() {
  const found = tabs.find((tab) => tab.hash === location.hash);
  if (found) {
    selectAlbum(found.hash.slice(1));
    document.querySelector("#galeri").scrollIntoView();
  }
}
selectAlbum("album-mwt");
activateHash();
window.addEventListener("hashchange", activateHash);
document.querySelectorAll(".album-open").forEach((link) =>
  link.addEventListener("click", () => {
    selectAlbum(link.hash.slice(1));
    requestAnimationFrame(() =>
      document.querySelector("#galeri").scrollIntoView(),
    );
  }),
);
tabs.forEach((tab, index) => {
  tab.addEventListener("click", (event) => {
    event.preventDefault();
    selectAlbum(tab.hash.slice(1));
    history.replaceState(null, "", tab.hash);
  });
  tab.addEventListener("keydown", (event) => {
    const changes = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(event.key in changes)) return;
    event.preventDefault();
    const next = tabs[changes[event.key]];
    next.focus();
    next.click();
  });
});

