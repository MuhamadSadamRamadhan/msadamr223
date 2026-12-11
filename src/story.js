import gsap from "gsap";

export function animatedFigures() {
  const formatter = new Intl.NumberFormat("id-ID");
  const metrics = [...document.querySelectorAll(".stat-grid b")].map(element => ({
    element,
    label: element.textContent,
    total: Number(element.textContent.replaceAll(".", ""))
  }));
  // One trigger for the overview keeps layout work independent of the KPI count.
  const state = { fraction: 1 };
  const restore = () => metrics.forEach(({element,label}) => {
    if (element.textContent !== label) element.textContent = label;
  });
  gsap.from(state, {
    fraction: 0,
    duration: 1.05,
    ease: "power2.out",
    scrollTrigger: { trigger: ".stat-grid", start: "top 96%", once: true },
    immediateRender: false,
    onUpdate: () => metrics.forEach(({element,total}) => {
      const text = formatter.format(Math.round(total * state.fraction));
      if (element.textContent !== text) element.textContent = text;
    }),
    onComplete: restore
  });
  return restore;
}
