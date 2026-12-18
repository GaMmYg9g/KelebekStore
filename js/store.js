
/* KELEBEKSTORE - TIENDA PÚBLICA */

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
  let cart = JSON.parse(localStorage.getItem("kelebek_cart") || "[]");
  let selectedCategory = "all";
  let searchTerm = "";

  function imageUrl(path) {
    if (!path) return "icons/logo.png";
    if (/^https?:\/\//i.test(path)) return path;

    return db.storage
      .from(CONFIG.storageBucket)
      .getPublicUrl(path)
      .data.publicUrl;
  }

  function saveCart() {
    localStorage.setItem("kelebek_cart", JSON.stringify(cart));
    renderCart();
  }

  function activeOffer(productId) {
    const now = Date.now();

    return offers.find(offer =>
      offer.product_id === productId &&
      offer.is_active &&
      (!offer.start_at || new Date(offer.start_at).getTime() <= now) &&
      (!offer.end_at || new Date(offer.end_at).getTime() >= now)
    );
  }

  function productPrice(product) {
    const offer = activeOffer(product.id);
    const discount = offer ? Number(offer.discount_percent || 0) : 0;

    return {
      cup: product.price == null ? null :
        Number(product.price) * (1 - discount / 100),
      usd: product.price_usd == null ? null :
        Number(product.price_usd) * (1 - discount / 100),
      discount
    };
  }

  function priceText(product) {
    const prices = productPrice(product);
    const parts = [];

    if (prices.cup !== null) parts.push(`${money(prices.cup)} CUP`);
    if (prices.usd !== null) parts.push(`${money(prices.usd)} USD`);

    return parts.join(" · ");
  }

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
          ${offer ? `<span class="offer-badge">-${prices.discount}%</span>` : ""}
          ${!available ? `<span class="soldout-badge">Agotado</span>` : ""}
        </div>
        <div class="product-info">
          <h3>${escapeHTML(product.name)}</h3>
          <p class="product-description">${escapeHTML(product.description || "")}</p>
          <div class="product-price">
            ${offer && product.price != null
              ? `<del>${money(product.price)} CUP</del>` : ""}
            <strong>${priceText(product) || "Consultar precio"}</strong>
          </div>
          <button class="add-cart-btn" data-add="${product.id}"
                  ${!available ? "disabled" : ""}>
            <i class="fa-solid fa-cart-plus"></i>
            ${available ? "Añadir al carrito" : "Agotado"}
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

  function renderCategories() {
    const nav = $("categoriesNav");
    if (!nav) return;

    nav.innerHTML = `
      <button class="category-chip ${selectedCategory === "all" ? "active" : ""}"
              data-category="all">Todos</button>
      ${categories.map(category => `
        <button class="category-chip ${selectedCategory === category.id ? "active" : ""}"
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
          .toLowerCase().includes(searchTerm);

      return categoryMatch && searchMatch;
    });
  }

  function renderProducts() {
    const grid = $("productsGrid");
    const empty = $("emptyState");
    if (!grid) return;

    const list = filteredProducts();

    grid.innerHTML = list.map(productCard).join("");
    if (empty) empty.classList.toggle("hidden", list.length > 0);

    const title = $("sectionTitle");
    if (title) {
      title.innerHTML = selectedCategory === "all"
        ? '<i class="fa-solid fa-box"></i> Todos los productos'
        : '<i class="fa-solid fa-box"></i> Productos';
    }
  }

  function renderOffers() {
    const section = $("offersSection");
    const grid = $("offersGrid");
    if (!section || !grid) return;

    const now = Date.now();
    const active = offers.filter(offer =>
      offer.is_active &&
      (!offer.start_at || new Date(offer.start_at).getTime() <= now) &&
      (!offer.end_at || new Date(offer.end_at).getTime() >= now)
    );

    const offerProducts = active
      .map(offer => products.find(p => p.id === offer.product_id))
      .filter(Boolean);

    grid.innerHTML = offerProducts.map(productCard).join("");
    section.classList.toggle("hidden", offerProducts.length === 0);
  }

  function addToCart(id) {
    const product = products.find(p => p.id === id);
    if (!product || product.is_available === false) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ id, quantity: 1 });
    }

    saveCart();
  }

  function changeQuantity(id, amount) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;

    item.quantity += amount;
    if (item.quantity <= 0) {
      cart = cart.filter(entry => entry.id !== id);
    }

    saveCart();
  }

  function renderCart() {
    const body = $("cartBody");
    const badge = $("cartBadge");
    const totalElement = $("cartTotal");

    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (badge) badge.textContent = count;

    if (!body) return;

    let totalCup = 0;
    let totalUsd = 0;
    let hasCup = false;
    let hasUsd = false;

    body.innerHTML = cart.map(item => {
      const product = products.find(p => p.id === item.id);
      if (!product) return "";

      const prices = productPrice(product);

      if (prices.cup !== null) {
        totalCup += prices.cup * item.quantity;
        hasCup = true;
      }
      if (prices.usd !== null) {
        totalUsd += prices.usd * item.quantity;
        hasUsd = true;
      }

      return `
        <div class="cart-item">
          <img src="${imageUrl(product.image_path)}" alt="">
          <div class="cart-item-info">
            <strong>${escapeHTML(product.name)}</strong>
            <span>${priceText(product)}</span>
            <div class="quantity-controls">
              <button data-qty="${product.id}" data-change="-1">−</button>
              <span>${item.quantity}</span>
              <button data-qty="${product.id}" data-change="1">+</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    if (!cart.length) {
      body.innerHTML = '<p class="empty-cart">Tu carrito está vacío.</p>';
    }

    if (totalElement) {
      totalElement.textContent =
        `${hasCup ? money(totalCup) + " CUP" : ""}` +
        `${hasCup && hasUsd ? " · " : ""}` +
        `${hasUsd ? money(totalUsd) + " USD" : ""}` ||
        "0.00";
    }
  }

  function openCart() {
  $("cartDrawer")?.classList.add("open");
  $("drawerOverlay")?.classList.add("open");
  $("cartDrawer")?.setAttribute("aria-hidden", "false");

  // Ocultar el botón flotante de información
  $("fabStack")?.classList.add("cart-open");
}

function closeCart() {
  $("cartDrawer")?.classList.remove("open");
  $("drawerOverlay")?.classList.remove("open");
  $("cartDrawer")?.setAttribute("aria-hidden", "true");

  // Mostrar nuevamente el botón de información
  $("fabStack")?.classList.remove("cart-open");
}

  function checkout() {
    if (!cart.length) {
      alert("Tu carrito está vacío.");
      return;
    }

    const lines = ["¡Hola! Quiero realizar este pedido en KelebekStore:"];
    let totalCup = 0;
    let totalUsd = 0;

    cart.forEach(item => {
      const product = products.find(p => p.id === item.id);
      if (!product) return;

      const prices = productPrice(product);
      lines.push(`• ${product.name} x${item.quantity} — ${priceText(product)}`);

      if (prices.cup !== null) totalCup += prices.cup * item.quantity;
      if (prices.usd !== null) totalUsd += prices.usd * item.quantity;
    });

    if (totalCup) lines.push(`Total: ${money(totalCup)} CUP`);
    if (totalUsd) lines.push(`Total: ${money(totalUsd)} USD`);

    lines.push("Por favor, confirmen la disponibilidad. ¡Gracias!");

    const phone = String(CONFIG.whatsappPedidos).replace(/\D/g, "");
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;

    window.open(url, "_blank");
  }

  async function loadStore() {
    const status = $("connectionStatus");

    try {
      if (status) status.textContent = "Cargando tienda...";

      const [catResult, productResult, offerResult] = await Promise.all([
        db.from("categories")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        db.from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        db.from("offers").select("*").eq("is_active", true)
      ]);

      if (catResult.error) throw catResult.error;
      if (productResult.error) throw productResult.error;
      if (offerResult.error) throw offerResult.error;

      categories = catResult.data || [];
      products = productResult.data || [];
      offers = offerResult.data || [];

      localStorage.setItem("kelebek_products_cache", JSON.stringify(products));
      localStorage.setItem("kelebek_categories_cache", JSON.stringify(categories));
      localStorage.setItem("kelebek_offers_cache", JSON.stringify(offers));

      renderCategories();
      renderProducts();
      renderOffers();
      renderCart();

      if (status) status.textContent = "Tienda actualizada.";
    } catch (error) {
      console.error("Error cargando la tienda:", error);

      try {
        products = JSON.parse(localStorage.getItem("kelebek_products_cache") || "[]");
        categories = JSON.parse(localStorage.getItem("kelebek_categories_cache") || "[]");
        offers = JSON.parse(localStorage.getItem("kelebek_offers_cache") || "[]");

        renderCategories();
        renderProducts();
        renderOffers();
        renderCart();

        if (status) status.textContent = "Sin conexión. Mostrando datos guardados.";
      } catch {
        if (status) status.textContent = "No se pudo cargar la tienda. Comprueba tu conexión.";
      }
    }
  }

  function setupEvents() {
    $("categoriesNav")?.addEventListener("click", event => {
      const button = event.target.closest("[data-category]");
      if (!button) return;

      selectedCategory = button.dataset.category;
      renderCategories();
      renderProducts();
    });

    $("searchInput")?.addEventListener("input", event => {
      searchTerm = event.target.value.trim().toLowerCase();
      $("clearSearch")?.classList.toggle("hidden", !searchTerm);
      renderProducts();
    });

    $("clearSearch")?.addEventListener("click", () => {
      $("searchInput").value = "";
      searchTerm = "";
      $("clearSearch").classList.add("hidden");
      renderProducts();
    });

    document.addEventListener("click", event => {
      const add = event.target.closest("[data-add]");
      if (add) addToCart(add.dataset.add);

      const quantity = event.target.closest("[data-qty]");
      if (quantity) {
        changeQuantity(quantity.dataset.qty, Number(quantity.dataset.change));
      }

      const image = event.target.closest("[data-lightbox]");
      if (image) {
        $("lightboxImg").src = image.dataset.lightbox;
        $("lightbox")?.classList.add("open");
      }
    });

    $("cartBtn")?.addEventListener("click", openCart);
    $("closeCart")?.addEventListener("click", closeCart);
    $("drawerOverlay")?.addEventListener("click", closeCart);
    $("checkoutBtn")?.addEventListener("click", checkout);
    $("clearCart")?.addEventListener("click", () => {
      if (confirm("¿Vaciar todo el carrito?")) {
        cart = [];
        saveCart();
      }
    });

    $("lightboxClose")?.addEventListener("click", () => {
      $("lightbox")?.classList.remove("open");
    });

    $("infoFab")?.addEventListener("click", () => {
      $("fabStack")?.classList.toggle("active");
    });

    $("fabMaps")?.addEventListener("click", () => {
      const panel = $("locationPanel");
      panel?.classList.toggle("open");
      $("fabMaps")?.setAttribute(
        "aria-expanded",
        panel?.classList.contains("open") ? "true" : "false"
      );
    });

    $("fabInstagram")?.setAttribute("href", CONFIG.instagram);
    $("fabWhatsapp")?.setAttribute(
      "href",
      `https://wa.me/${String(CONFIG.whatsappPedidos).replace(/\D/g, "")}`
    );
    $("fabCall")?.addEventListener("click", () => {
      window.location.href = `tel:${CONFIG.telefono}`;
    });

    $("locationAddress").textContent = CONFIG.direccion;
    $("locationMapBtn")?.setAttribute("href", CONFIG.mapsUrl);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    renderCart();
    loadStore();
  });

})();
