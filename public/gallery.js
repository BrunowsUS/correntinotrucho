document.querySelectorAll(".gallery").forEach(gallery => {
  const strip = gallery.querySelector(".strip");
  const slides = [...strip.querySelectorAll("a")];
  const arrows = gallery.querySelector(".arrows");
  const dialog = gallery.querySelector("dialog");
  const viewer = dialog.querySelector("img");
  const caption = dialog.querySelector("figcaption");
  const controls = dialog.querySelector(".viewer-controls");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;

  function move(direction) {
    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    const last = strip.scrollWidth - strip.clientWidth;
    let left = strip.scrollLeft + direction * step;
    if (direction < 0 && strip.scrollLeft < 2) left = last;
    if (direction > 0 && strip.scrollLeft >= last - 2) left = 0;
    strip.scrollTo({ left, behavior: motion.matches ? "instant" : "smooth" });
  }

  arrows.firstElementChild.onclick = () => move(-1);
  arrows.lastElementChild.onclick = () => move(1);
  arrows.hidden = false;
  gallery.classList.add("enhanced");

  if (typeof dialog.showModal !== "function") return;

  function show(index) {
    current = (index + slides.length) % slides.length;
    const link = slides[current];
    viewer.src = link.href;
    const story = link.parentElement.querySelector("p");
    viewer.alt = story ? link.querySelector("img").alt : "";
    caption.textContent = story?.textContent ?? link.querySelector("img").alt;
    controls.querySelector("span").textContent = `${current + 1} / ${slides.length}`;
  }

  slides.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.insertAdjacentHTML("beforeend", '<svg aria-hidden="true"><use href="#expand"/></svg>');
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      show(index);
      dialog.showModal();
    });
  });
  controls.firstElementChild.onclick = () => show(current - 1);
  controls.lastElementChild.onclick = () => show(current + 1);
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  viewer.onerror = () => {
    caption.textContent = document.body.dataset.imageError || "No se pudo cargar la captura completa.";
  };
});
