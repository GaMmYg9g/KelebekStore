
/* =========================================
   KELEBEK STORE — INSTALACIÓN PWA
   ANDROID + IPHONE
========================================= */

(() => {
  "use strict";

  let installPrompt = null;

  let installButton = null;
  let iosModal = null;

  /* =========================================
     DETECTAR DISPOSITIVO
  ========================================= */

  const isIOS = () => {
    return (
      /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (
        navigator.platform === "MacIntel" &&
        navigator.maxTouchPoints > 1
      )
    );
  };

  const isStandalone = () => {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  };

  const isSafari = () => {
    const ua = navigator.userAgent;

    return (
      /Safari/i.test(ua) &&
      !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua)
    );
  };

  /* =========================================
     MOSTRAR / OCULTAR BOTÓN
  ========================================= */

  const showInstallButton = () => {
    if (!installButton || isStandalone()) return;

    installButton.classList.remove("hidden");
    installButton.style.display = "flex";
  };

  const hideInstallButton = () => {
    if (!installButton) return;

    installButton.classList.add("hidden");
    installButton.style.display = "none";
  };

  /* =========================================
     CREAR VENTANA IPHONE
  ========================================= */

  const createIOSModal = () => {
    if (document.getElementById("iosInstallModal")) {
      iosModal = document.getElementById("iosInstallModal");
      return;
    }

    iosModal = document.createElement("div");

    iosModal.id = "iosInstallModal";
    iosModal.className = "ios-install-overlay";

    iosModal.innerHTML = `
      <div
        class="ios-install-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="iosInstallTitle"
      >

        <button
          type="button"
          class="ios-install-close"
          id="iosInstallClose"
          aria-label="Cerrar"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="ios-install-logo">
          <img src="icons/logo.png" alt="Kelebek">
        </div>

        <div class="ios-install-heading">
          <span class="ios-install-kicker">
            KELEBEK STORE
          </span>

          <h2 id="iosInstallTitle">
            Instala Kelebek en tu iPhone
          </h2>

          <p>
            Ten nuestra tienda siempre a mano,
            directamente en tu pantalla de inicio.
          </p>
        </div>

        <div class="ios-install-warning" id="iosSafariWarning">
          <i class="fa-brands fa-safari"></i>

          <div>
            <strong>Importante</strong>
            <p>
              Para seguir estos pasos, abre KelebekStore
              desde el navegador Safari de tu iPhone.
            </p>
          </div>
        </div>

        <div class="ios-install-steps">

          <div class="ios-install-step">
            <div class="ios-step-number">1</div>

            <div class="ios-step-content">
              <strong>Abre el menú Compartir</strong>

              <p>
                En Safari, pulsa el botón Compartir,
                que tiene forma de cuadrado con una
                flecha hacia arriba.
              </p>

              <div class="ios-step-visual">
                <i class="fa-solid fa-arrow-up-from-bracket"></i>
                <span>Compartir</span>
              </div>
            </div>
          </div>

          <div class="ios-install-step">
            <div class="ios-step-number">2</div>

            <div class="ios-step-content">
              <strong>Añadir a pantalla de inicio</strong>

              <p>
                Desliza las opciones del menú si es necesario
                y selecciona «Añadir a pantalla de inicio».
              </p>

              <div class="ios-step-visual">
                <i class="fa-solid fa-square-plus"></i>
                <span>Añadir a pantalla de inicio</span>
              </div>
            </div>
          </div>

          <div class="ios-install-step">
            <div class="ios-step-number">3</div>

            <div class="ios-step-content">
              <strong>Confirma la instalación</strong>

              <p>
                Pulsa «Añadir» en la parte superior.
                ¡Y listo! Kelebek aparecerá junto
                a tus aplicaciones.
              </p>

              <div class="ios-step-visual">
                <i class="fa-solid fa-check-circle"></i>
                <span>Añadir</span>
              </div>
            </div>
          </div>

        </div>

        <div class="ios-install-success">
          <i class="fa-solid fa-gift"></i>

          <div>
            <strong>¡Kelebek siempre contigo!</strong>
            <p>
              Accede a nuestra tienda desde tu pantalla
              de inicio cuando quieras.
            </p>
          </div>
        </div>

        <button
          type="button"
          class="ios-install-understood"
          id="iosInstallUnderstood"
        >
          Entendido
        </button>

      </div>
    `;

    document.body.appendChild(iosModal);

    document
      .getElementById("iosInstallClose")
      .addEventListener("click", closeIOSModal);

    document
      .getElementById("iosInstallUnderstood")
      .addEventListener("click", closeIOSModal);

    iosModal.addEventListener("click", (event) => {
      if (event.target === iosModal) {
        closeIOSModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        iosModal.classList.contains("open")
      ) {
        closeIOSModal();
      }
    });
  };

  /* =========================================
     ABRIR / CERRAR VENTANA IPHONE
  ========================================= */

  const openIOSModal = () => {
    if (!iosModal) createIOSModal();

    const warning = document.getElementById("iosSafariWarning");

    if (warning) {
      warning.style.display = isSafari() ? "none" : "flex";
    }

    iosModal.classList.add("open");
    document.body.classList.add("ios-install-open");

    const closeButton = document.getElementById("iosInstallClose");

    if (closeButton) {
      closeButton.focus();
    }
  };

  const closeIOSModal = () => {
    if (!iosModal) return;

    iosModal.classList.remove("open");
    document.body.classList.remove("ios-install-open");
  };

  /* =========================================
     INSTALACIÓN ANDROID
  ========================================= */

  const installAndroid = async () => {
    if (!installPrompt) return;

    const promptEvent = installPrompt;

    try {
      promptEvent.prompt();

      const result = await promptEvent.userChoice;

      if (result && result.outcome === "accepted") {
        console.log("KelebekStore: instalación aceptada.");
      }

    } catch (error) {
      console.warn(
        "No se pudo completar la instalación:",
        error
      );

    } finally {
      installPrompt = null;
      hideInstallButton();
    }
  };

  /* =========================================
     ACCIÓN DEL BOTÓN
  ========================================= */

  const handleInstallClick = async () => {
    if (isStandalone()) {
      hideInstallButton();
      return;
    }

    if (isIOS()) {
      openIOSModal();
      return;
    }

    if (installPrompt) {
      await installAndroid();
    }
  };

  /* =========================================
     INICIALIZAR BOTÓN EXISTENTE
  ========================================= */

  const initializeButton = () => {
    installButton = document.getElementById("installBtn");

    if (!installButton) {
      console.warn(
        "KelebekStore: no se encontró el botón installBtn."
      );
      return;
    }

    installButton.addEventListener(
      "click",
      handleInstallClick
    );

    if (isStandalone()) {
      hideInstallButton();
      return;
    }

    if (isIOS()) {
      createIOSModal();
      showInstallButton();
    }
  };

  /* =========================================
     EVENTO DE INSTALACIÓN ANDROID
  ========================================= */

  const initializeInstallEvents = () => {

    window.addEventListener(
      "beforeinstallprompt",
      (event) => {
        event.preventDefault();

        installPrompt = event;

        if (!isStandalone() && !isIOS()) {
          showInstallButton();
        }
      }
    );

    window.addEventListener(
      "appinstalled",
      () => {
        installPrompt = null;
        hideInstallButton();

        console.log("KelebekStore instalada correctamente.");
      }
    );

    window.addEventListener("pageshow", () => {
      if (isStandalone()) {
        hideInstallButton();
      }
    });
  };

  /* =========================================
     SERVICE WORKER
  ========================================= */

  const registerServiceWorker = () => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("./sw.js")
      .then(() => {
        console.log("KelebekStore: Service Worker registrado.");
      })
      .catch((error) => {
        console.warn(
          "No se pudo registrar el Service Worker:",
          error
        );
      });
  };

  /* =========================================
     INICIO
  ========================================= */

  const start = () => {
    initializeButton();

    initializeInstallEvents();

    registerServiceWorker();
  };

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      start
    );
  } else {
    start();
  }

})();
