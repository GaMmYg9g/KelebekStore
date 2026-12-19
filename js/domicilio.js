
/* ============================================================
   KELEBEKSTORE - SISTEMA DE ENTREGA A DOMICILIO
   ============================================================ */

(() => {
  "use strict";

  window.DOMICILIO_CONFIG = {
    activo: true,
    precio: 200,
    moneda: "CUP",
    mensaje: "200 CUP en todo Ciego de Ávila"
  };

  window.DomicilioState = {
    incluir: false,
    nombre: "",
    movil: "",
    direccion: ""
  };

  const state = window.DomicilioState;
  const config = window.DOMICILIO_CONFIG;

  let seguroModal;
  let datosModal;
  let checkbox;

  function crearInterfaz() {
    const footer = document.querySelector(".cart-footer");
    if (!footer) return;

    // Casilla de entrega a domicilio
    const domicilioBox = document.createElement("div");
    domicilioBox.id = "domicilioOption";
    domicilioBox.className = "domicilio-option";

    domicilioBox.innerHTML = `
      <label class="domicilio-check-label">
        <input type="checkbox" id="domicilioCheckbox">
        <span>
          <strong>Solicitar entrega a domicilio</strong>
          <small>${config.mensaje}</small>
        </span>
      </label>
    `;

    footer.insertBefore(domicilioBox, footer.firstChild);

    checkbox = document.getElementById("domicilioCheckbox");

    // Modal de segunda oportunidad
    const seguro = document.createElement("div");
    seguro.id = "domicilioSeguroModal";
    seguro.className = "domicilio-modal";
    seguro.style.display = "none";

    seguro.innerHTML = `
      <div class="domicilio-modal-box">
        <h2>
          <i class="fa-solid fa-motorcycle"></i>
          ¿Olvidaste el domicilio?
        </h2>

        <p>
          No has seleccionado entrega a domicilio.
          Por solo <strong>${config.precio} ${config.moneda}</strong>
          podemos llevar tu pedido hasta tu puerta en Ciego de Ávila.
        </p>

        <div class="domicilio-actions">
          <button type="button" class="btn-secondary" id="seguroNo">
            No, recogeré
          </button>

          <button type="button" class="btn-primary" id="seguroSi">
            Sí, agregar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(seguro);

    // Modal de datos de entrega
    const datos = document.createElement("div");
    datos.id = "datosDomicilioModal";
    datos.className = "domicilio-modal";
    datos.style.display = "none";

    datos.innerHTML = `
      <div class="domicilio-modal-box">
        <h2>
          <i class="fa-solid fa-motorcycle"></i>
          Datos de entrega
        </h2>

        <p>
          Completa estos datos para recibir tu pedido en casa.
        </p>

        <form id="formDomicilio">
          <div class="domicilio-form-group">
            <label for="domNombre">Nombre del comprador</label>
            <input
              type="text"
              id="domNombre"
              required
              autocomplete="name"
              placeholder="Ej: Ana Pérez">
          </div>

          <div class="domicilio-form-group">
            <label for="domMovil">Móvil para contactar</label>
            <input
              type="tel"
              id="domMovil"
              required
              autocomplete="tel"
              placeholder="Ej: 55555555">
          </div>

          <div class="domicilio-form-group">
            <label for="domDireccion">Dirección exacta</label>
            <textarea
              id="domDireccion"
              required
              autocomplete="street-address"
              placeholder="Calle, número, entre calles y referencias..."></textarea>
          </div>

          <div class="domicilio-actions">
            <button type="button" class="btn-secondary" id="datosCancelar">
              Cancelar
            </button>

            <button type="submit" class="btn-primary">
              Guardar datos
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(datos);

    seguroModal = seguro;
    datosModal = datos;

    conectarEventos();
    insertarEstilos();
  }

  function insertarEstilos() {
    const style = document.createElement("style");

    style.textContent = `
      .domicilio-option {
        padding: 12px;
        margin-bottom: 14px;
        border: 1px solid var(--gold, #d4af37);
        border-radius: 12px;
      }

      .domicilio-check-label {
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
      }

      .domicilio-check-label input {
        width: 21px;
        height: 21px;
        accent-color: var(--gold, #d4af37);
        flex-shrink: 0;
      }

      .domicilio-check-label span {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .domicilio-check-label small {
        color: var(--gray-600, #666);
      }

      .domicilio-modal {
        position: fixed;
        inset: 0;
        z-index: 10000;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(0, 0, 0, .75);
      }

      .domicilio-modal-box {
        width: 100%;
        max-width: 430px;
        max-height: 90vh;
        overflow-y: auto;
        padding: 22px;
        color: var(--gray-900, #111);
        background: var(--white, #fff);
        border: 2px solid var(--gold, #d4af37);
        border-radius: 16px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, .3);
      }

      .domicilio-modal-box h2 {
        margin: 0 0 12px;
        font-size: 20px;
      }

      .domicilio-modal-box h2 i {
        color: var(--gold-dark, #b8942b);
      }

      .domicilio-modal-box p {
        line-height: 1.5;
        margin-bottom: 18px;
      }

      .domicilio-form-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 14px;
      }

      .domicilio-form-group label {
        font-weight: 600;
      }

      .domicilio-form-group input,
      .domicilio-form-group textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid #ccc;
        border-radius: 8px;
        font: inherit;
      }

      .domicilio-form-group textarea {
        min-height: 85px;
        resize: vertical;
      }

      .domicilio-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }

      .domicilio-actions button {
        flex: 1;
        min-height: 43px;
      }

      @media (max-width: 380px) {
        .domicilio-actions {
          flex-direction: column;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function abrirSeguro() {
    if (seguroModal) seguroModal.style.display = "flex";
  }

  function cerrarSeguro() {
    if (seguroModal) seguroModal.style.display = "none";
  }

  function abrirDatos() {
    document.getElementById("domNombre").value = state.nombre;
    document.getElementById("domMovil").value = state.movil;
    document.getElementById("domDireccion").value = state.direccion;

    if (datosModal) datosModal.style.display = "flex";
  }

  function cerrarDatos() {
    if (datosModal) datosModal.style.display = "none";
  }

  function cancelarDatos() {
    state.incluir = false;

    if (checkbox) checkbox.checked = false;

    cerrarDatos();
  }

  function conectarEventos() {
    checkbox.addEventListener("change", () => {
      state.incluir = checkbox.checked;

      if (state.incluir) {
        abrirDatos();
      }
    });

    document.getElementById("seguroSi").addEventListener("click", () => {
      cerrarSeguro();

      state.incluir = true;
      checkbox.checked = true;

      abrirDatos();
    });

    document.getElementById("seguroNo").addEventListener("click", () => {
      cerrarSeguro();

      state.incluir = false;
      checkbox.checked = false;

      // El módulo de tienda continuará el pedido sin domicilio.
      if (typeof window.KELEBEK_CONTINUAR_PEDIDO === "function") {
        window.KELEBEK_CONTINUAR_PEDIDO();
      }
    });

    document.getElementById("datosCancelar").addEventListener("click", cancelarDatos);

    document.getElementById("formDomicilio").addEventListener("submit", event => {
      event.preventDefault();

      state.nombre = document.getElementById("domNombre").value.trim();
      state.movil = document.getElementById("domMovil").value.trim();
      state.direccion = document.getElementById("domDireccion").value.trim();

      if (!state.nombre || !state.movil || !state.direccion) {
        alert("Por favor, completa todos los campos.");
        return;
      }

      state.incluir = true;
      checkbox.checked = true;

      cerrarDatos();
    });
  }

  // API que utilizará store.js
  window.DomicilioAPI = {
    validarCheckout() {
      if (!config.activo) return true;

      if (!state.incluir) {
        abrirSeguro();
        return false;
      }

      if (!state.nombre || !state.movil || !state.direccion) {
        abrirDatos();
        return false;
      }

      return true;
    },

    obtenerDatos() {
      return {
        incluir: state.incluir,
        nombre: state.nombre,
        movil: state.movil,
        direccion: state.direccion,
        precio: Number(config.precio),
        moneda: config.moneda
      };
    },

    limpiar() {
      state.incluir = false;
      state.nombre = "";
      state.movil = "";
      state.direccion = "";

      if (checkbox) checkbox.checked = false;
    }
  };

  document.addEventListener("DOMContentLoaded", crearInterfaz);

})();
