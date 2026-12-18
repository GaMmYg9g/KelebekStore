
/* =========================================
   KELEBEK STORE — INSTALACIÓN PWA
========================================= */

(() => {
  "use strict";

  let installPrompt = null;

  const createInstallButton = () => {
    if (document.getElementById("installAppButton")) return;

    const button = document.createElement("button");
    button.id = "installAppButton";
    button.type = "button";
    button.textContent = "📲 Instalar KelebekStore";
    button.setAttribute("aria-label", "Instalar KelebekStore");

    Object.assign(button.style, {
      position: "fixed",
      left: "16px",
      bottom: "18px",
      zIndex: "1500",
      padding: "12px 16px",
      border: "0",
      borderRadius: "30px",
      background: "#ec4899",
      color: "#ffffff",
      fontWeight: "700",
      fontSize: "13px",
      boxShadow: "0 5px 18px rgba(0,0,0,.18)",
      cursor: "pointer",
      display: "none"
    });

    button.addEventListener("click", async () => {
      if (!installPrompt) return;

      installPrompt.prompt();

      try {
        await installPrompt.userChoice;
      } catch (error) {
        console.warn("No se pudo completar la instalación:", error);
      }

      installPrompt = null;
      button.style.display = "none";
    });

    document.body.appendChild(button);
  };

  const start = () => {
    createInstallButton();

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      installPrompt = event;

      const button = document.getElementById("installAppButton");
      if (button) button.style.display = "block";
    });

    window.addEventListener("appinstalled", () => {
      installPrompt = null;

      const button = document.getElementById("installAppButton");
      if (button) button.style.display = "none";
    });

    // Registrar el Service Worker si está disponible.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js")
        .catch((error) => {
          console.warn("No se pudo registrar el Service Worker:", error);
        });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
