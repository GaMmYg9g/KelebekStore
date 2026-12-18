
/* =========================================
   KELEBEK STORE — FUNCIONES NAVIDEÑAS
========================================= */

(() => {
  "use strict";

  const start = () => {
    const today = new Date();
    const month = today.getMonth();
    const day = today.getDate();

    // Activar decoración únicamente en diciembre.
    const isChristmas = month === 11;

    if (!isChristmas) return;

    document.body.classList.add("christmas-theme");

    // Evitar duplicar el mensaje.
    if (document.querySelector(".christmas-banner")) return;

    const banner = document.createElement("section");
    banner.className = "christmas-banner";
    banner.setAttribute("aria-label", "Temporada navideña");

    const title = document.createElement("h2");
    title.textContent =
      day >= 24 && day <= 26
        ? "¡Feliz Navidad! 🎄"
        : "¡La magia de la Navidad llegó! 🎄";

    const message = document.createElement("p");
    message.textContent =
      "Descubre nuestros productos y encuentra algo especial.";

    banner.append(title, message);

    const hero =
      document.querySelector("#hero") ||
      document.querySelector(".hero") ||
      document.querySelector("main");

    if (hero) {
      hero.parentNode.insertBefore(banner, hero.nextSibling);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
