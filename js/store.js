
/* ============================================================
   KELEBEKSTORE - TIENDA PÚBLICA
   PRECIOS CUP/USD Y SELECCIÓN DE MONEDA
   DIÁLOGOS PERSONALIZADOS KELEBEK
   ============================================================ */

(() => {
  "use strict";

  const CONFIG = window.KELEBEK_CONFIG;

  const db = window.supabase.createClient(
    CONFIG.supabaseUrl,
    CONFIG.supabaseKey
  );

  const $ = id => document.getElementById(id);
  const money = value => Number(value || 0).toFixed(2);

  let products = [];
  let categories = [];
  let offers = [];

  let cart = JSON.parse(
    localStorage.getItem("kelebek_cart") || "[]"
  );

  let selectedCategory = "all";
  let searchTerm = "";
  let pendingProduct = null;

  // Compatibilidad con carritos anteriores.
  cart = cart.map(item => ({
    ...item,
    currency: item.currency === "usd" ? "usd" : "cup"
  }));

  /* ============================================================
     DIÁLOGOS PERSONALIZADOS KELEBEK
     ============================================================ */

  function crearDialogoKelebek() {
    if ($("kelebekDialog")) return;

    const modal = document.createElement("div");

    modal.id = "kelebekDialog";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "kelebekDialogTitle");
    modal.setAttribute("aria-describedby", "kelebekDialogMessage");

    modal.style.cssText = `
      position:fixed;
      inset:0;
      z-index:15000;
      display:none;
      align-items:center;
      justify-content:center;
      padding:18px;
      background:rgba(0,0,0,.82);
      backdrop-filter:blur(5px);
      box-sizing:border-box;
    `;

    modal.innerHTML = `
      <div style="
        width:100%;
        max-width:370px;
        padding:25px 22px;
        border:1.5px solid #d4af37;
        border-radius:18px;
        background:#111;
        color:#fff;
        box-shadow:0 15px 45px rgba(0,0,0,.55);
        box-sizing:border-box;
        text-align:center;
      ">

        <div style="
          color:#d4af37;
          font-size:30px;
          margin-bottom:12px;
        ">
          <i class="fa-solid fa-crown"></i>
        </div>

        <h2
          id="kelebekDialogTitle"
          style="
            margin:0 0 12px;
            color:#d4af37;
            font-size:1.25rem;
          ">
        </h2>

        <p
          id="kelebekDialogMessage"
          style="
            margin:0;
            color:#eee;
            line-height:1.55;
            font-size:.96rem;
            white-space:pre-line;
          ">
        </p>

        <div
          id="kelebekDialogButtons"
          style="
            display:flex;
            flex-direction:column;
            gap:10px;
            margin-top:23px;
          ">
        </div>

      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", event => {
      if (event.target === modal) {
        cerrarDialogoKelebek();
      }
    });
  }

  function cerrarDialogoKelebek() {
    const modal = $("kelebekDialog");

    if (modal) {
      modal.style.display = "none";
    }
  }

  function mostrarDialogoKelebek(
    titulo,
    mensaje,
    botones = [
      {
        texto: "Entendido",
        tipo: "primary"
      }
    ]
  ) {
    crearDialogoKelebek();

    $("kelebekDialogTitle").textContent = titulo;
    $("kelebekDialogMessage").textContent = mensaje;

    const container = $("kelebekDialogButtons");

    container.innerHTML = botones.map((boton, index) => {

      const esSecundario = boton.tipo === "secondary";

      return `
        <button
          type="button"
          data-dialog-action="${index}"
          style="
            width:100%;
            min-height:44px;
            padding:11px 16px;
            border-radius:10px;
            border:1px solid #d4af37;
            background:${esSecundario ? "#222" : "#d4af37"};
            color:${esSecundario ? "#d4af37" : "#111"};
            font-size:.95rem;
            font-weight:700;
            cursor:pointer;
          ">
          ${escapeHTML(boton.texto)}
        </button>
      `;

    }).join("");

    container.querySelectorAll("[data-dialog-action]")
      .forEach(button => {

        button.addEventListener("click", () => {

          const index = Number(button.dataset.dialogAction);
          const accion = botones[index];

          cerrarDialogoKelebek();

          if (typeof accion.accion === "function") {
            accion.accion();
          }

        });

      });

    $("kelebekDialog").style.display = "flex";
  }

  // Cerrar diálogo con Escape.
  document.addEventListener("keydown", event => {

    if (
      event.key === "Escape" &&
      $("kelebekDialog")?.style.display === "flex"
    ) {
      cerrarDialogoKelebek();
    }

  });

  /* ============================================================
     IMÁGENES
     ============================================================ */

  function imageUrl(path) {
    if (!path) return "icons/logo.png";

    if (/^https?:\/\//i.test(path)) return path;

    return db.storage
      .from(CONFIG.storageBucket)
      .getPublicUrl(path)
      .data.publicUrl;
  }

  /* ============================================================
     PRECIOS Y OFERTAS
     ============================================================ */

  function activeOffer(productId) {
    const now = Date.now();

    return offers.find(offer =>
      offer.product_id === productId &&
      offer.is_active &&
      (!offer.start_at ||
        new Date(offer.start_at).getTime() <= now) &&
      (!offer.end_at ||
        new Date(offer.end_at).getTime() >= now)
    );
  }

  function productPrice(product) {
    const offer = activeOffer(product.id);

    const discount = offer
      ? Number(offer.discount_percent || 0)
      : 0;

    return {
      cup: product.price == null
        ? null
        : Number(product.price) * (1 - discount / 100),

      usd: product.price_usd == null
        ? null
        : Number(product.price_usd) * (1 - discount / 100),

      discount
    };
  }

  /*
   * PRECIOS DE LAS TARJETAS
   * CUP y USD se generan como elementos independientes.
   */

  function priceText(product) {
    const prices = productPrice(product);

    const cupHTML = prices.cup !== null &&
      Number.isFinite(prices.cup)
      ? `
        <span class="price-cup"
          style="
            display:block !important;
            width:100%;
            color:#d4af37;
            line-height:1.4;
          ">
          ${money(prices.cup)} CUP
        </span>
      `
      : "";

    const usdHTML = prices.usd !== null &&
      Number.isFinite(prices.usd)
      ? `
        <span class="price-usd"
          style="
            display:block !important;
            width:100%;
            margin-top:3px;
            color:#8a6b12;
            font-size:.82rem;
            font-weight:700;
            line-height:1.4;
          ">
          ${money(prices.usd)} USD
        </span>
      `
      : "";

    if (!cupHTML && !usdHTML) {
      return `
        <span class="price-cup">
          Consultar precio
        </span>
      `;
    }

    return cupHTML + usdHTML;
  }

  /* ============================================================
     CARRITO
     ============================================================ */

  function saveCart() {
    localStorage.setItem(
      "kelebek_cart",
      JSON.stringify(cart)
    );

    renderCart();
  }

  /* ============================================================
     SELECTOR DE MONEDA
     ============================================================ */

  function crearSelectorMoneda() {
    if ($("currencyModal")) return;

    const modal = document.createElement("div");

    modal.id = "currencyModal";

    modal.style.cssText = `
      position:fixed;
      inset:0;
      z-index:12000;
      display:none;
      align-items:center;
      justify-content:center;
      padding:18px;
      background:rgba(0,0,0,.78);
    `;

    modal.innerHTML = `
      <div style="
        width:100%;
        max-width:360px;
        padding:24px;
        border:2px solid #d4af37;
        border-radius:16px;
        background:#fff;
        color:#111;
        box-sizing:border-box;
        text-align:center;
      ">

        <h2 style="margin:0 0 10px">
          ¿En qué moneda pagarás?
        </h2>

        <p id="currencyProductName"
           style="margin:0 0 20px;color:#555">
        </p>

        <div id="currencyPriceInfo"
             style="margin-bottom:20px">
        </div>

        <div style="
          display:flex;
          flex-direction:column;
          gap:12px;
        ">

          <button
            type="button"
            id="payCupBtn"
            class="btn-primary">
            Pagar en CUP
          </button>

          <button
            type="button"
            id="payUsdBtn"
            class="btn-primary">
            Pagar en USD
          </button>

          <button
            type="button"
            id="cancelCurrencyBtn"
            class="btn-secondary">
            Cancelar
          </button>

        </div>
      </div>
    `;

    document.body.appendChild(modal);

    $("payCupBtn").addEventListener("click", () => {
      confirmarMoneda("cup");
    });

    $("payUsdBtn").addEventListener("click", () => {
      confirmarMoneda("usd");
    });

    $("cancelCurrencyBtn").addEventListener(
      "click",
      cerrarSelectorMoneda
    );

    modal.addEventListener("click", event => {
      if (event.target === modal) {
        cerrarSelectorMoneda();
      }
    });
  }

  function abrirSelectorMoneda(id) {
    const product = products.find(p => p.id === id);

    if (!product || product.is_available === false) return;

    const prices = productPrice(product);

    if (
      (prices.cup === null || !Number.isFinite(prices.cup)) &&
      (prices.usd === null || !Number.isFinite(prices.usd))
    ) {
      mostrarDialogoKelebek(
        "Precio no disponible",
        "Este producto no tiene un precio disponible."
      );

      return;
    }

    pendingProduct = product;

    $("currencyProductName").textContent = product.name;

    $("currencyPriceInfo").innerHTML = `
      ${prices.cup !== null && Number.isFinite(prices.cup)
        ? `<div style="margin:6px 0">
             <strong>${money(prices.cup)} CUP</strong>
           </div>`
        : ""}

      ${prices.usd !== null && Number.isFinite(prices.usd)
        ? `<div style="margin:6px 0">
             <strong>${money(prices.usd)} USD</strong>
           </div>`
        : ""}
    `;

    $("payCupBtn").style.display =
      prices.cup !== null && Number.isFinite(prices.cup)
        ? "block"
        : "none";

    $("payUsdBtn").style.display =
      prices.usd !== null && Number.isFinite(prices.usd)
        ? "block"
        : "none";

    $("currencyModal").style.display = "flex";
  }

  function cerrarSelectorMoneda() {
    $("currencyModal").style.display = "none";
    pendingProduct = null;
  }

  function confirmarMoneda(currency) {
    if (!pendingProduct) return;

    const product = pendingProduct;
    const prices = productPrice(product);

    if (
      (currency === "cup" &&
        (prices.cup === null || !Number.isFinite(prices.cup))) ||
      (currency === "usd" &&
        (prices.usd === null || !Number.isFinite(prices.usd)))
    ) {
      mostrarDialogoKelebek(
        "Moneda no disponible",
        "La moneda seleccionada no tiene un precio disponible."
      );

      return;
    }

    addToCart(product.id, currency);
    cerrarSelectorMoneda();
  }

  /* ============================================================
     AÑADIR PRODUCTOS AL CARRITO
     ============================================================ */

  function addToCart(id, currency) {
    const product = products.find(p => p.id === id);

    if (!product || product.is_available === false) return;

    const existing = cart.find(item =>
      item.id === id &&
      item.currency === currency
    );

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id,
        quantity: 1,
        currency
      });
    }

    saveCart();
    openCart();
  }

  function changeQuantity(id, currency, amount) {
    const item = cart.find(entry =>
      entry.id === id &&
      entry.currency === currency
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
      cart = cart.filter(entry => entry !== item);
    }

    if (!cart.length && window.DomicilioAPI) {
      window.DomicilioAPI.limpiar();
    }

    saveCart();
  }

  /* ============================================================
     TARJETAS DE PRODUCTOS
     ============================================================ */

  function productCard(product) {
    const prices = productPrice(product);
    const available = product.is_available !== false;
    const offer = activeOffer(product.id);

    return `
      <article class="product-card">

        <div class="product-image-wrap">

          <img class="product-image"
               src="${imageUrl(product.image_path)}"
               alt="${escapeHTML(product.name)}"
               loading="lazy"
               data-lightbox="${imageUrl(product.image_path)}"
               onerror="this.src='icons/logo.png'">

          ${offer
            ? `<span class="offer-badge">-${prices.discount}%</span>`
            : ""}

          ${!available
            ? `<span class="soldout-badge">Agotado</span>`
            : ""}

        </div>

        <div class="product-info">

          <h3>${escapeHTML(product.name)}</h3>

          <p class="product-description">
            ${escapeHTML(product.description || "")}
          </p>

          <div class="product-price"
               style="
                 display:flex;
                 flex-direction:column;
                 align-items:flex-start;
                 gap:3px;
                 width:100%;
               ">

            ${offer && product.price != null
              ? `<del>${money(product.price)} CUP</del>`
              : ""}

            ${offer && product.price_usd != null
              ? `<del>${money(product.price_usd)} USD</del>`
              : ""}

            <div class="product-price-values"
                 style="
                   display:flex !important;
                   flex-direction:column !important;
                   align-items:flex-start;
                   width:100%;
                   gap:3px;
                 ">

              ${priceText(product)}

            </div>

          </div>

          <button class="add-cart-btn"
                  data-add="${product.id}"
                  ${!available ? "disabled" : ""}>

            <i class="fa-solid fa-cart-plus"></i>

            ${available
              ? "Añadir al carrito"
              : "Agotado"}

          </button>

        </div>

      </article>
    `;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  /* ============================================================
     CATEGORÍAS
     ============================================================ */

  function renderCategories() {
    const nav = $("categoriesNav");

    if (!nav) return;

    nav.innerHTML = `
      <button class="category-chip ${
        selectedCategory === "all" ? "active" : ""
      }"
      data-category="all">
        Todos
      </button>

      ${categories.map(category => `
        <button class="category-chip ${
          selectedCategory === category.id ? "active" : ""
        }"
        data-category="${category.id}">

          ${escapeHTML(category.name)}

        </button>
      `).join("")}
    `;
  }

  function filteredProducts() {
    return products.filter(product => {

      const categoryMatch =
        selectedCategory === "all" ||
        product.category_id === selectedCategory;

      const searchMatch =
        !searchTerm ||
        `${product.name} ${product.description || ""}`
          .toLowerCase()
          .includes(searchTerm);

      return categoryMatch && searchMatch;
    });
  }

  function renderProducts() {
    const grid = $("productsGrid");
    const empty = $("emptyState");

    if (!grid) return;

    const list = filteredProducts();

    grid.innerHTML = list.map(productCard).join("");

    if (empty) {
      empty.classList.toggle("hidden", list.length > 0);
    }

    const title = $("sectionTitle");

    if (title) {
      title.innerHTML = selectedCategory === "all"
        ? '<i class="fa-solid fa-box"></i> Todos los productos'
        : '<i class="fa-solid fa-box"></i> Productos';
    }
  }

  /* ============================================================
     OFERTAS
     ============================================================ */

  function renderOffers() {
    const section = $("offersSection");
    const grid = $("offersGrid");

    if (!section || !grid) return;

    const now = Date.now();

    const active = offers.filter(offer =>
      offer.is_active &&
      (!offer.start_at ||
        new Date(offer.start_at).getTime() <= now) &&
      (!offer.end_at ||
        new Date(offer.end_at).getTime() >= now)
    );

    const offerProducts = active
      .map(offer =>
        products.find(p => p.id === offer.product_id)
      )
      .filter(Boolean);

    grid.innerHTML = offerProducts
      .map(productCard)
      .join("");

    section.classList.toggle(
      "hidden",
      offerProducts.length === 0
    );
  }

  /* ============================================================
     RENDERIZAR CARRITO
     ============================================================ */

  function renderCart() {
    const body = $("cartBody");
    const badge = $("cartBadge");
    const totalElement = $("cartTotal");

    const count = cart.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    if (badge) badge.textContent = count;

    if (!body) return;

    let totalCup = 0;
    let totalUsd = 0;

    body.innerHTML = cart.map(item => {

      const product = products.find(
        p => p.id === item.id
      );

      if (!product) return "";

      const prices = productPrice(product);
      const currency = item.currency === "usd" ? "usd" : "cup";
      const unitPrice = prices[currency];

      if (unitPrice === null || !Number.isFinite(unitPrice)) {
        return "";
      }

      const subtotal = unitPrice * item.quantity;

      if (currency === "cup") {
        totalCup += subtotal;
      } else {
        totalUsd += subtotal;
      }

      return `
        <div class="cart-item">

          <img src="${imageUrl(product.image_path)}" alt="">

          <div class="cart-item-info">

            <strong>
              ${escapeHTML(product.name)}
            </strong>

            <span>
              ${money(unitPrice)} ${currency.toUpperCase()}
            </span>

            <span style="
              font-size:.85em;
              font-weight:600;
              color:${currency === "usd" ? "#247a45" : "#9a7620"};
            ">
              Pago en ${currency.toUpperCase()}
            </span>

            <div class="quantity-controls">

              <button
                data-qty="${product.id}"
                data-currency="${currency}"
                data-change="-1">
                −
              </button>

              <span>${item.quantity}</span>

              <button
                data-qty="${product.id}"
                data-currency="${currency}"
                data-change="1">
                +
              </button>

            </div>

          </div>

          <strong>
            ${money(subtotal)} ${currency.toUpperCase()}
          </strong>

        </div>
      `;
    }).join("");

    if (!cart.length) {
      body.innerHTML = `
        <p class="empty-cart">
          Tu carrito está vacío.
        </p>
      `;
    }

    if (totalElement) {
      const totals = [];

      if (totalCup > 0) {
        totals.push(`${money(totalCup)} CUP`);
      }

      if (totalUsd > 0) {
        totals.push(`${money(totalUsd)} USD`);
      }

      totalElement.textContent = totals.join(" · ") || "0.00";
    }
  }

  /* ============================================================
     ABRIR Y CERRAR CARRITO
     ============================================================ */

  function openCart() {
    $("cartDrawer")?.classList.add("open");
    $("drawerOverlay")?.classList.add("open");

    $("cartDrawer")?.setAttribute(
      "aria-hidden",
      "false"
    );

    $("fabStack")?.classList.add("cart-open");
  }

  function closeCart() {
    $("cartDrawer")?.classList.remove("open");
    $("drawerOverlay")?.classList.remove("open");

    $("cartDrawer")?.setAttribute(
      "aria-hidden",
      "true"
    );

    $("fabStack")?.classList.remove("cart-open");
  }

  /* ============================================================
     FORMATO DE FECHA Y DINERO PARA WHATSAPP
     ============================================================ */

  function formatoPedido(value) {
    return new Intl.NumberFormat("es-CU", {
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  }

  function dineroPedido(value, moneda) {
    return `$${formatoPedido(value)} ${moneda}`;
  }

  /* ============================================================
     GENERAR Y ENVIAR PEDIDO A WHATSAPP
     ============================================================ */

  function procederConCheckout() {
    if (!cart.length) {
      mostrarDialogoKelebek(
        "Carrito vacío",
        "Añade algún producto antes de continuar con tu pedido."
      );

      return;
    }

    const domicilio = window.DomicilioAPI
      ? window.DomicilioAPI.obtenerDatos()
      : {
          incluir: false
        };

    const lines = [];

    const fecha = new Intl.DateTimeFormat("es-CU", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date());

    lines.push("*NUEVO PEDIDO - KELEBEK*");

    lines.push(
      fecha.charAt(0).toUpperCase() + fecha.slice(1)
    );

    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("");
    lines.push("*DETALLE DEL PEDIDO*");
    lines.push("");

    let totalCup = 0;
    let totalUsd = 0;
    let articulos = 0;
    let numero = 0;

    cart.forEach(item => {

      const product = products.find(
        p => p.id === item.id
      );

      if (!product) return;

      const currency = item.currency === "usd" ? "usd" : "cup";
      const prices = productPrice(product);
      const unitPrice = prices[currency];

      if (unitPrice === null || !Number.isFinite(unitPrice)) {
        return;
      }

      numero++;
      articulos += item.quantity;

      const subtotal = unitPrice * item.quantity;
      const moneda = currency.toUpperCase();

      lines.push(
        `*${numero}. ${product.name}*`
      );

      lines.push(
        `    Moneda elegida: ${moneda}`
      );

      lines.push(
        `    ${item.quantity} × ${dineroPedido(unitPrice, moneda)}`
      );

      lines.push(
        `    Subtotal: ${dineroPedido(subtotal, moneda)}`
      );

      if (currency === "cup") {
        totalCup += subtotal;
      } else {
        totalUsd += subtotal;
      }

      lines.push("");
    });

    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("");

    if (domicilio.incluir) {

      const costoDomicilio = Number(domicilio.precio || 0);

      totalCup += costoDomicilio;

      lines.push("*ENTREGA A DOMICILIO*");
      lines.push("");

      lines.push(`Nombre: ${domicilio.nombre}`);
      lines.push(`Teléfono: ${domicilio.movil}`);
      lines.push(`Dirección: ${domicilio.direccion}`);

      lines.push(
        `Costo de entrega: ${dineroPedido(costoDomicilio, "CUP")}`
      );

      lines.push("");

    } else {

      lines.push("*TIPO DE ENTREGA*");
      lines.push("Recogida por el cliente");
      lines.push("");

    }

    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("");
    lines.push("*RESUMEN*");
    lines.push("");

    if (totalCup > 0) {
      lines.push(
        `   Total CUP: ${dineroPedido(totalCup, "CUP")}`
      );
    }

    if (totalUsd > 0) {
      lines.push(
        `   Total USD: ${dineroPedido(totalUsd, "USD")}`
      );
    }

    lines.push(`   Artículos: ${articulos}`);

    lines.push("");
    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("");
    lines.push("   ¡Pedido enviado!");
    lines.push("   Gracias por tu preferencia");
    lines.push("   Te responderemos pronto");
    lines.push("");
    lines.push("   *¡Disfruta tu compra!*");

    const phone = String(
      CONFIG.whatsappPedidos
    ).replace(/\D/g, "");

    const url =
      `https://wa.me/${phone}?text=${encodeURIComponent(
        lines.join("\n")
      )}`;

    sessionStorage.setItem(
      "kelebek_pedido_pendiente",
      "si"
    );

    sessionStorage.removeItem(
      "kelebek_salio_whatsapp"
    );

    const whatsappWindow = window.open(
      url,
      "_blank"
    );

    if (!whatsappWindow) {
      sessionStorage.removeItem(
        "kelebek_pedido_pendiente"
      );

      mostrarDialogoKelebek(
        "No se pudo abrir WhatsApp",
        "Comprueba los permisos del navegador e inténtalo nuevamente. Tu carrito se ha conservado."
      );
    }
  }

  /* ============================================================
     CHECKOUT
     ============================================================ */

  function checkout() {
    if (!cart.length) {
      mostrarDialogoKelebek(
        "Carrito vacío",
        "Añade algún producto antes de continuar con tu pedido."
      );

      return;
    }

    if (
      window.DomicilioAPI &&
      !window.DomicilioAPI.validarCheckout()
    ) {
      return;
    }

    procederConCheckout();
  }

  window.KELEBEK_CONTINUAR_PEDIDO =
    procederConCheckout;

  /* ============================================================
     CONFIRMACIÓN AL REGRESAR DE WHATSAPP
     ============================================================ */

  function crearConfirmacionWhatsApp() {
    if ($("pedidoWhatsAppModal")) return;

    const modal = document.createElement("div");

    modal.id = "pedidoWhatsAppModal";

    modal.style.cssText = `
      position:fixed;
      inset:0;
      z-index:11000;
      display:none;
      align-items:center;
      justify-content:center;
      padding:16px;
      background:rgba(0,0,0,.75);
    `;

    modal.innerHTML = `
      <div style="
        width:100%;
        max-width:400px;
        padding:22px;
        border:2px solid #d4af37;
        border-radius:16px;
        background:#fff;
        color:#111;
        box-sizing:border-box;
        text-align:center;
      ">

        <h2 style="margin-top:0">

          <i class="fa-brands fa-whatsapp"
             style="color:#25D366">
          </i>

          ¿Lograste enviar tu pedido?

        </h2>

        <p>
          Confirma si enviaste el mensaje por WhatsApp.
          Si ocurrió algún error, puedes conservar tu carrito.
        </p>

        <div style="
          display:flex;
          flex-direction:column;
          gap:10px;
          margin-top:20px;
        ">

          <button
            type="button"
            id="pedidoEnviadoSi"
            class="btn-primary">
            Sí, vaciar carrito
          </button>

          <button
            type="button"
            id="pedidoEnviadoNo"
            class="btn-secondary">
            No, conservar carrito
          </button>

        </div>

      </div>
    `;

    document.body.appendChild(modal);

    $("pedidoEnviadoSi").addEventListener("click", () => {

      cart = [];

      saveCart();

      if (window.DomicilioAPI) {
        window.DomicilioAPI.limpiar();
      }

      sessionStorage.removeItem(
        "kelebek_pedido_pendiente"
      );

      sessionStorage.removeItem(
        "kelebek_salio_whatsapp"
      );

      modal.style.display = "none";

      closeCart();

    });

    $("pedidoEnviadoNo").addEventListener("click", () => {

      sessionStorage.removeItem(
        "kelebek_pedido_pendiente"
      );

      sessionStorage.removeItem(
        "kelebek_salio_whatsapp"
      );

      modal.style.display = "none";

    });
  }

  function revisarRegresoWhatsApp() {
    const pendiente =
      sessionStorage.getItem(
        "kelebek_pedido_pendiente"
      ) === "si";

    const regreso =
      sessionStorage.getItem(
        "kelebek_salio_whatsapp"
      ) === "si";

    if (!pendiente || !regreso) return;

    const modal = $("pedidoWhatsAppModal");

    if (modal) {
      modal.style.display = "flex";
    }
  }

  function configurarRegresoWhatsApp() {
    crearConfirmacionWhatsApp();

    document.addEventListener(
      "visibilitychange",
      () => {

        if (
          document.hidden &&
          sessionStorage.getItem(
            "kelebek_pedido_pendiente"
          ) === "si"
        ) {

          sessionStorage.setItem(
            "kelebek_salio_whatsapp",
            "si"
          );

        } else {

          revisarRegresoWhatsApp();

        }

      }
    );

    window.addEventListener(
      "pageshow",
      revisarRegresoWhatsApp
    );

    window.addEventListener(
      "focus",
      revisarRegresoWhatsApp
    );

    revisarRegresoWhatsApp();
  }

  /* ============================================================
     CARGAR TIENDA DESDE SUPABASE
     ============================================================ */

  async function loadStore() {
    const status = $("connectionStatus");

    try {

      if (status) {
        status.textContent = "Cargando tienda...";
      }

      const [
        catResult,
        productResult,
        offerResult
      ] = await Promise.all([

        db.from("categories")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", {
            ascending: true
          }),

        db.from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", {
            ascending: false
          }),

        db.from("offers")
          .select("*")
          .eq("is_active", true)

      ]);

      if (catResult.error) {
        throw catResult.error;
      }

      if (productResult.error) {
        throw productResult.error;
      }

      if (offerResult.error) {
        throw offerResult.error;
      }

      categories = catResult.data || [];
      products = productResult.data || [];
      offers = offerResult.data || [];

      localStorage.setItem(
        "kelebek_products_cache",
        JSON.stringify(products)
      );

      localStorage.setItem(
        "kelebek_categories_cache",
        JSON.stringify(categories)
      );

      localStorage.setItem(
        "kelebek_offers_cache",
        JSON.stringify(offers)
      );

      renderCategories();
      renderProducts();
      renderOffers();
      renderCart();

      if (status) {
        status.textContent = "Tienda actualizada.";
      }

    } catch (error) {

      console.error(
        "Error cargando la tienda:",
        error
      );

      try {

        products = JSON.parse(
          localStorage.getItem(
            "kelebek_products_cache"
          ) || "[]"
        );

        categories = JSON.parse(
          localStorage.getItem(
            "kelebek_categories_cache"
          ) || "[]"
        );

        offers = JSON.parse(
          localStorage.getItem(
            "kelebek_offers_cache"
          ) || "[]"
        );

        renderCategories();
        renderProducts();
        renderOffers();
        renderCart();

        if (status) {
          status.textContent =
            "Sin conexión. Mostrando datos guardados.";
        }

      } catch {

        if (status) {
          status.textContent =
            "No se pudo cargar la tienda. Comprueba tu conexión.";
        }

      }
    }
  }

  /* ============================================================
     EVENTOS
     ============================================================ */

  function setupEvents() {
    crearDialogoKelebek();
    crearSelectorMoneda();

    $("categoriesNav")?.addEventListener(
      "click",
      event => {

        const button = event.target.closest(
          "[data-category]"
        );

        if (!button) return;

        selectedCategory = button.dataset.category;

        renderCategories();
        renderProducts();

      }
    );

    $("searchInput")?.addEventListener(
      "input",
      event => {

        searchTerm = event.target.value
          .trim()
          .toLowerCase();

        $("clearSearch")?.classList.toggle(
          "hidden",
          !searchTerm
        );

        renderProducts();

      }
    );

    $("clearSearch")?.addEventListener(
      "click",
      () => {

        $("searchInput").value = "";

        searchTerm = "";

        $("clearSearch").classList.add("hidden");

        renderProducts();

      }
    );

    document.addEventListener(
      "click",
      event => {

        const add = event.target.closest(
          "[data-add]"
        );

        if (add) {
          abrirSelectorMoneda(add.dataset.add);
        }

        const quantity = event.target.closest(
          "[data-qty]"
        );

        if (quantity) {

          changeQuantity(
            quantity.dataset.qty,
            quantity.dataset.currency,
            Number(quantity.dataset.change)
          );

        }

        const image = event.target.closest(
          "[data-lightbox]"
        );

        if (image) {

          $("lightboxImg").src =
            image.dataset.lightbox;

          $("lightbox")?.classList.add("open");

        }

      }
    );

    $("cartBtn")?.addEventListener(
      "click",
      openCart
    );

    $("closeCart")?.addEventListener(
      "click",
      closeCart
    );

    $("drawerOverlay")?.addEventListener(
      "click",
      closeCart
    );

    $("checkoutBtn")?.addEventListener(
      "click",
      checkout
    );

    $("clearCart")?.addEventListener(
      "click",
      () => {

        if (!cart.length) {
          mostrarDialogoKelebek(
            "Carrito vacío",
            "No hay productos que eliminar."
          );

          return;
        }

        mostrarDialogoKelebek(
          "¿Vaciar el carrito?",
          "Se eliminarán todos los productos y los datos de entrega guardados.",
          [
            {
              texto: "Cancelar",
              tipo: "secondary"
            },
            {
              texto: "Sí, vaciar carrito",
              tipo: "primary",
              accion: () => {

                cart = [];

                saveCart();

                if (window.DomicilioAPI) {
                  window.DomicilioAPI.limpiar();
                }

              }
            }
          ]
        );

      }
    );

    $("lightboxClose")?.addEventListener(
      "click",
      () => {
        $("lightbox")?.classList.remove("open");
      }
    );

    $("infoFab")?.addEventListener(
      "click",
      () => {
        $("fabStack")?.classList.toggle("active");
      }
    );

    $("fabMaps")?.addEventListener(
      "click",
      () => {

        const panel = $("locationPanel");

        panel?.classList.toggle("open");

        $("fabMaps")?.setAttribute(
          "aria-expanded",
          panel?.classList.contains("open")
            ? "true"
            : "false"
        );

      }
    );

    $("fabInstagram")?.setAttribute(
      "href",
      CONFIG.instagram
    );

    $("fabWhatsapp")?.setAttribute(
      "href",
      `https://wa.me/${
        String(CONFIG.whatsappPedidos).replace(/\D/g, "")
      }`
    );

    $("fabCall")?.addEventListener(
      "click",
      () => {
        window.location.href = `tel:${CONFIG.telefono}`;
      }
    );

    if ($("locationAddress")) {
      $("locationAddress").textContent =
        CONFIG.direccion;
    }

    $("locationMapBtn")?.setAttribute(
      "href",
      CONFIG.mapsUrl
    );
  }

  /* ============================================================
     INICIO
     ============================================================ */

  document.addEventListener(
    "DOMContentLoaded",
    () => {

      setupEvents();

      renderCart();

      loadStore();

      configurarRegresoWhatsApp();

    }
  );

})();
