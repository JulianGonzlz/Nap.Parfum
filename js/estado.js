/* ESTADO GLOBAL Y REFERENCIAS AL DOM
   Este archivo se carga PRIMERO y define todas las variables globales y referencias compartidas.
   Los otros archivos dependen de estas variables. */

// Referencias al DOM - elementos que se reutilizan en múltiples funciones
const menuButton = document.getElementById("menu-button");
const closeMenuButton = document.getElementById("close-menu");
const menuHomeButton = document.getElementById("menu-home-button");
const menuFaqButton = document.getElementById("menu-faq-button");
const menuLateral = document.getElementById("menu-lateral");
const overlay = document.getElementById("overlay");
const inicio = document.getElementById("inicio");
const destacados = document.getElementById("destacados");
const catalogo = document.getElementById("catalogo");
const preguntasFrecuentes = document.getElementById("preguntas-frecuentes");
const detalle = document.getElementById("detalle");
const detalleContainer = document.getElementById("detalle-container");
const featuredContainer = document.getElementById("featured-container");
const catalogoContainer = document.getElementById("catalogo-container");
const catalogoTitulo = document.getElementById("catalogo-titulo");
const catalogoConteo = document.getElementById("catalogo-conteo");
const ordenSelect = document.getElementById("orden-select");
const filtrosActivos = document.getElementById("filtros-activos");
const filtroCategoriaContenedor = document.getElementById("filtro-categoria");
const filtroGeneroContenedor = document.getElementById("filtro-genero");
const filtroMarcaContenedor = document.getElementById("filtro-marca");
const filtroAromaContenedor = document.getElementById("filtro-aroma");
const filtroPrecioContenedor = document.getElementById("filtro-precio");
const verTodosButton = document.getElementById("ver-todos-button");
const limpiarFiltrosButton = document.getElementById("limpiar-filtros-button");
const cartButton = document.getElementById("cart-button");
const cartCount = document.getElementById("cart-count");
const carrito = document.getElementById("carrito");
const cartContainer = document.getElementById("cart-container");
const cartBackButton = document.getElementById("cart-back-button");
const toastCarrito = document.getElementById("toast-carrito");
const header = document.querySelector("header");
const logo = document.querySelector(".logo");
const searchInput = document.getElementById("search-input");

// Seguridad: todo texto que se inserte con innerHTML debe pasar por aca para evitar inyeccion de HTML (XSS).
const ENTIDADES_HTML = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escaparHTML(valor) {
	return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ENTIDADES_HTML[caracter]);
}

// Estado de la aplicación
let perfumes = [];
// Los filtros son de selección múltiple y se acumulan entre sí. categoriasActivas
// (Árabe / Diseñador) se comparte entre el bloque "Explorar" y el panel "Filtrar".
let categoriasActivas = new Set();
let marcasActivas = new Set();
let generosActivos = new Set();
let preciosActivos = new Set();
let aromasActivos = new Set();
let textoSearchActivo = "";
// Orden elegido en el catalogo ("" = orden del catalogo).
let ordenActivo = "";

// Vista visible ("inicio", "catalogo", "faq" o "detalle") y perfume abierto en el detalle.
let vistaActual = "inicio";
let perfumeDetalleId = "";
// Mientras se restaura una vista desde la URL no se escriben entradas nuevas en el historial.
let restaurandoHistorial = false;

// Estado del scroll y header
let ultimaPosicionScroll = window.scrollY;
let frameScrollPendiente = false;
let scrollHaciaAbajo = false;

// Temporizadores
let temporizadorHeader;
let temporizadorToast;
let temporizadorOcultarToast;
let temporizadorSearch;
