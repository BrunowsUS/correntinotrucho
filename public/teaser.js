(() => {
  const poster = document.querySelector("#teaser .poster");
  const template = document.querySelector("#teaser template");
  const failure = document.querySelector("#teaser-error");

  poster.addEventListener("click", event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    const player = template.content.querySelector("video").cloneNode(true);
    player.poster = poster.querySelector("img").currentSrc;
    player.src = poster.href;
    failure.hidden = true;
    player.addEventListener("error", () => {
      const focused = document.activeElement === player;
      player.replaceWith(poster);
      failure.hidden = false;
      if (focused) poster.focus({ preventScroll: true });
    }, { once: true });
    poster.replaceWith(player);
    player.focus({ preventScroll: true });
    // Keep native controls available if the browser requires a second gesture.
    player.play().catch(() => {});
  });
})();
