(() => {
  const menu = document.querySelector(".menu");
  const header = menu.closest("header");
  const narrow = matchMedia("(max-width: 1010px)");

  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
  }
  narrow.addEventListener("change", () => setMenu(false));
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("click", event => {
    if (!header.contains(event.target) || event.target.closest("a")) setMenu(false);
  });
  header.addEventListener("focusout", event => {
    if (!header.contains(event.relatedTarget)) setMenu(false);
  });
  header.addEventListener("keydown", event => {
    if (event.key === "Escape" && narrow.matches) {
      setMenu(false);
      menu.focus();
    }
  });

  const cover = document.querySelector(".cover");
  const chapters = [...cover.querySelectorAll(".chapter")];
  const scenes = [...cover.querySelectorAll(".scene")];
  const slider = cover.querySelector(".slider");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const steps = [...slider.querySelectorAll("[aria-pressed]")];
  let active = 0;
  let pointer = null;

  function show(position) {
    const index = (position + chapters.length) % chapters.length;
    if (index === active) return;
    for (const image of scenes[index].querySelectorAll("[data-src]")) {
      image.src = image.dataset.src;
      image.removeAttribute("data-src");
    }
    cover.style.setProperty("--shift", position > active ? "48px" : "-48px");
    cover.classList.toggle("changing", !reduced.matches);
    steps.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      chapters[i].hidden = scenes[i].hidden = i !== index;
    });
    slider.querySelector("b").textContent = String(index + 1).padStart(2, "0");
    active = index;
  }
  slider.firstElementChild.onclick = () => show(active - 1);
  slider.querySelector(".forward").onclick = () => show(active + 1);
  steps.forEach((button, i) => button.onclick = () => show(i));
  cover.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(active - 1);
    if (event.key === "ArrowRight") show(active + 1);
  });
  cover.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button, a")) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    cover.setPointerCapture(event.pointerId);
  });
  cover.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    if (Math.abs(dx) > 8) cover.classList.add("dragging");
    cover.style.setProperty("--drag", Math.max(-60, Math.min(60, dx * .32)) + "px");
  });
  cover.addEventListener("lostpointercapture", () => {
    pointer = null;
    cover.classList.remove("dragging");
  });
  cover.addEventListener("pointerup", event => {
    if (pointer?.id !== event.pointerId) return;
    const x = event.clientX - pointer.x;
    const y = event.clientY - pointer.y;
    pointer = null;
    if (Math.abs(x) > Math.max(42, Math.abs(y) * 1.4)) show(active + (x < 0 ? 1 : -1));
  });
})();
