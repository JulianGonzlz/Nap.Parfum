/* BRUMA DE LA PORTADA
   Pregunta "¿A qué querés oler?": una niebla suave sigue el dedo o el mouse y, al elegir un aroma,
   aparecen los perfumes que mejor lo representan. "Ver todos" abre el catalogo con ese aroma filtrado. */

const brumaCanvas = document.getElementById("bruma-canvas");
const brumaContexto = brumaCanvas.getContext("2d");
const brumaPregunta = document.querySelector(".bruma-pregunta");
const brumaAromas = document.getElementById("bruma-aromas");
const brumaEstado = document.getElementById("bruma-estado");
const brumaResultados = document.getElementById("bruma-resultados");
const brumaVerTodos = document.getElementById("bruma-ver-todos");
const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");

const COLOR_BRUMA = [205, 180, 232];
const CANTIDAD_RESULTADOS = 4;
const RECORTE_GENERAL = [1, 0.05, 0.12, 0.9];
const RECORTE_COMPLETO = [1, 0, 0.04, 1];

let particulas = [];
let colorBruma = COLOR_BRUMA;
let colorVisible = [...COLOR_BRUMA];
let aromaElegido = "";
let escalaBruma = 1;
let frameBruma = 0;
let tiempoBruma = 0;
let punteroBruma = null;
let brumaVisible = true;
const manchaBruma = crearMancha();

// Foto recortada al frasco. perfume.recorte = [numero de foto, x, y, ancho] en fracciones de la foto.
// Las fotos unificadas (assets/Unificadas) no lo necesitan: usan el encuadre general.
// Los estilos se asignan desde JavaScript porque la politica de seguridad no admite estilos en el HTML.
function crearRecorte(perfume, alt, general = RECORTE_GENERAL) {
	const marco = document.createElement("div");
	marco.className = "recorte";
	if (!perfume.imagenes || !perfume.imagenes.length) return marco;
	const [numero, x, y, ancho] = Array.isArray(perfume.recorte) ? perfume.recorte : general;
	const alto = ancho * 0.9375; // Marco 4:5 sobre una foto 3:4.
	const imagen = document.createElement("img");
	imagen.src = perfume.imagenes[numero - 1] || perfume.imagenes[0];
	imagen.alt = alt;
	imagen.decoding = "async";
	imagen.style.width = `${100 / ancho}%`;
	imagen.style.left = `${(-x / ancho) * 100}%`;
	imagen.style.top = `${(-y / alto) * 100}%`;
	marco.append(imagen);
	return marco;
}

// Mancha difusa blanca: se dibuja una sola vez y se reutiliza para todas las particulas.
// El color se aplica al final sobre toda la niebla, asi las superposiciones no cambian de tono.
function crearMancha() {
	const mancha = document.createElement("canvas");
	mancha.width = mancha.height = 128;
	const contexto = mancha.getContext("2d");
	const degradado = contexto.createRadialGradient(64, 64, 0, 64, 64, 64);
	degradado.addColorStop(0, "rgb(255 255 255 / 0.55)");
	degradado.addColorStop(0.45, "rgb(255 255 255 / 0.18)");
	degradado.addColorStop(1, "rgb(255 255 255 / 0)");
	contexto.fillStyle = degradado;
	contexto.fillRect(0, 0, 128, 128);
	return mancha;
}

// El canvas trabaja en baja resolucion: la niebla es difusa y asi no exige al celular.
function medirBruma() {
	const { width, height } = inicio.getBoundingClientRect();
	const escala = width < 768 ? 0.4 : 0.5;
	const ancho = Math.max(1, Math.round(width * escala));
	const alto = Math.max(1, Math.round(height * escala));
	escalaBruma = escala;
	if (brumaCanvas.width !== ancho) brumaCanvas.width = ancho;
	if (brumaCanvas.height !== alto) brumaCanvas.height = alto;
}

function soltarParticula(x, y, vx, vy, tamano, opacidad) {
	const maximo = brumaCanvas.width < 320 ? 120 : 190;
	if (particulas.length >= maximo) particulas.shift();
	particulas.push({
		x, y, vx, vy,
		edad: 0,
		vida: 2.6 + Math.random() * 2.2,
		radio: (16 + Math.random() * 26) * tamano,
		opacidad: (0.2 + Math.random() * 0.2) * opacidad,
		giro: Math.random() * 6.3,
	});
}

// Nube que sale del centro de un elemento, como un perfume recien rociado.
function rociarDesde(elemento) {
	const marco = brumaCanvas.getBoundingClientRect();
	const caja = elemento.getBoundingClientRect();
	const x = (caja.left + caja.width / 2 - marco.left) * escalaBruma;
	const y = (caja.top + Math.min(caja.height, 400) / 2 - marco.top) * escalaBruma;
	const cantidad = brumaCanvas.width < 320 ? 34 : 54;
	for (let i = 0; i < cantidad; i += 1) {
		const angulo = Math.random() * Math.PI * 2;
		const fuerza = 20 + Math.random() * 150;
		soltarParticula(x, y, Math.cos(angulo) * fuerza * 1.5, Math.sin(angulo) * fuerza * 0.7 - 12, 1.7, 0.3);
	}
}

function dibujarBruma(momento) {
	frameBruma = 0;
	if (!brumaVisible || vistaActual !== "inicio" || document.hidden) return;
	const paso = Math.min(0.05, (momento - tiempoBruma) / 1000 || 0.016);
	const { width, height } = brumaCanvas;
	tiempoBruma = momento;
	// Niebla de fondo: siempre hay un poco, aunque nadie toque la pantalla.
	if (Math.random() < paso * (width < 320 ? 5 : 7)) {
		const base = Math.min(height, window.innerHeight * escalaBruma);
		soltarParticula(Math.random() * width, base * (0.5 + Math.random() * 0.5), (Math.random() - 0.5) * 14, -8 - Math.random() * 8, 2.2, 1);
	}
	brumaContexto.clearRect(0, 0, width, height);
	brumaContexto.globalCompositeOperation = "source-over";
	particulas = particulas.filter((particula) => {
		particula.edad += paso;
		return particula.edad < particula.vida;
	});
	particulas.forEach((p) => {
		const avance = p.edad / p.vida;
		const freno = Math.exp(-1.5 * paso);
		p.vx = p.vx * freno + Math.sin(p.giro + p.edad * 1.3 + p.y * 0.012) * 10 * paso;
		p.vy = p.vy * freno - 9 * paso;
		p.x += p.vx * paso;
		p.y += p.vy * paso;
		const radio = p.radio * (1 + avance * 2.6);
		brumaContexto.globalAlpha = p.opacidad * Math.sin(Math.PI * Math.min(1, avance * 0.94 + 0.06));
		brumaContexto.drawImage(manchaBruma, p.x - radio, p.y - radio, radio * 2, radio * 2);
	});
	// Pasa de a poco de un color a otro al elegir un aroma.
	colorVisible = colorVisible.map((canal, i) => canal + (colorBruma[i] - canal) * (1 - Math.exp(-3 * paso)));
	brumaContexto.globalAlpha = 1;
	brumaContexto.globalCompositeOperation = "source-in";
	brumaContexto.fillStyle = `rgb(${colorVisible.map(Math.round).join(" ")})`;
	brumaContexto.fillRect(0, 0, width, height);
	frameBruma = requestAnimationFrame(dibujarBruma);
}

// Arranca la animacion solo si la portada esta a la vista; se detiene sola al salir.
function animarBruma() {
	if (frameBruma || movimientoReducido.matches || !brumaVisible || vistaActual !== "inicio") return;
	tiempoBruma = performance.now();
	frameBruma = requestAnimationFrame(dibujarBruma);
}

// Los textos dorados se encienden donde esta el dedo o el mouse, desde un poco antes de tocarlos.
// Primero se miden todos y despues se cambian, para no recalcular la pagina por cada uno.
function iluminarTextos({ clientX, clientY }) {
	const textos = [brumaPregunta, ...brumaAromas.children].map((texto) => ({ texto, caja: texto.getBoundingClientRect() }));
	textos.forEach(({ texto, caja }) => {
		const x = clientX - caja.left;
		const y = clientY - caja.top;
		const cerca = x > -60 && x < caja.width + 60 && y > -50 && y < caja.height + 50;
		texto.classList.toggle("iluminada", cerca);
		if (!cerca) return;
		texto.style.setProperty("--luz-x", `${x}px`);
		texto.style.setProperty("--luz-y", `${y}px`);
	});
}

function apagarTextos() {
	inicio.querySelectorAll(".iluminada").forEach((texto) => texto.classList.remove("iluminada"));
}

function seguirPuntero(evento) {
	iluminarTextos(evento);
	const marco = brumaCanvas.getBoundingClientRect();
	const x = (evento.clientX - marco.left) * escalaBruma;
	const y = (evento.clientY - marco.top) * escalaBruma;
	if (punteroBruma) {
		const dx = x - punteroBruma.x;
		const dy = y - punteroBruma.y;
		if (dx * dx + dy * dy < 16) return;
		soltarParticula(x, y, dx * 2.2, dy * 2.2, 1.1, 0.45);
	}
	punteroBruma = { x, y };
}

function empezarToque(evento) {
	punteroBruma = null;
	seguirPuntero(evento.touches[0]);
	for (let i = 0; i < 7; i += 1) {
		soltarParticula(punteroBruma.x, punteroBruma.y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 70, 1.1, 0.4);
	}
}

function soltarPuntero() {
	apagarTextos();
	punteroBruma = null;
}

function renderizarAromas() {
	brumaAromas.innerHTML = AROMAS
		.filter((aroma) => perfumes.some((perfume) => notasDeAroma(perfume, aroma).length))
		.map((aroma) => `<button type="button" class="bruma-aroma" data-aroma="${escaparHTML(aroma.clave)}" aria-pressed="false">${escaparHTML(aroma.etiqueta)}</button>`)
		.join("");
}

// Primero los perfumes en stock donde ese aroma pesa mas dentro de sus notas.
function perfumesDeAroma(aroma) {
	return perfumes
		.map((perfume) => ({ perfume, notas: notasDeAroma(perfume, aroma) }))
		.filter((item) => item.notas.length)
		.map((item) => ({ ...item, peso: item.notas.length / listarNotas(item.perfume).length }))
		.sort((a, b) => Number(b.perfume.stock) - Number(a.perfume.stock) || b.peso - a.peso);
}

function crearResultadoBruma({ perfume, notas }, indice) {
	const enlace = document.createElement("a");
	enlace.className = "bruma-perfume";
	enlace.href = `?perfume=${encodeURIComponent(perfume.id)}`;
	enlace.dataset.id = perfume.id;
	enlace.style.animationDelay = `${0.25 + indice * 0.16}s`;
	const decant = perfume.decant || {};
	const precio = decant.disponible && decant.precio5ml ? `<span class="bruma-precio">Decant desde $${formatearPrecio(decant.precio5ml)}</span>` : "";
	enlace.append(crearRecorte(perfume, ""));
	enlace.insertAdjacentHTML("beforeend", `<span class="perfume-name">${escaparHTML(perfume.nombre)}</span><span class="bruma-notas">${escaparHTML([...new Set(notas)].slice(0, 3).join(", "))}</span>${precio}`);
	enlace.addEventListener("click", manejarClickDetalle);
	return enlace;
}

function elegirAroma(evento) {
	const boton = evento.target.closest(".bruma-aroma");
	if (!boton) return;
	const aroma = AROMAS.find((item) => item.clave === boton.dataset.aroma);
	const lista = perfumesDeAroma(aroma);
	aromaElegido = aroma.clave;
	colorBruma = aroma.color;
	brumaAromas.querySelectorAll(".bruma-aroma").forEach((otro) => otro.setAttribute("aria-pressed", String(otro === boton)));
	brumaEstado.textContent = `${lista.length === 1 ? "1 perfume" : `${lista.length} perfumes`} con ${aroma.etiqueta.toLowerCase()}`;
	brumaResultados.replaceChildren(...lista.slice(0, CANTIDAD_RESULTADOS).map(crearResultadoBruma));
	brumaVerTodos.textContent = lista.length > CANTIDAD_RESULTADOS ? `Ver los ${lista.length} en el catálogo` : "Ver en el catálogo";
	brumaVerTodos.hidden = false;
	medirBruma();
	if (!movimientoReducido.matches) {
		rociarDesde(boton);
		rociarDesde(brumaResultados);
	}
	// En celular los resultados quedan debajo: se baja apenas para que se vean aparecer.
	if (brumaResultados.getBoundingClientRect().top > window.innerHeight * 0.6) {
		const destino = brumaAromas.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 16;
		window.scrollTo({ top: destino, behavior: movimientoReducido.matches ? "auto" : "smooth" });
	}
}

function verAromaEnCatalogo() {
	reiniciarFiltros();
	limpiarBusqueda();
	aromasActivos.add(aromaElegido);
	sincronizarCheckboxesFiltro();
	abrirCatalogo();
}

function iniciarBruma() {
	renderizarAromas();
	medirBruma();
	// La portada abre con la niebla ya formada, en vez de empezar vacia.
	for (let i = 0; i < 22; i += 1) {
		const base = Math.min(brumaCanvas.height, window.innerHeight * escalaBruma);
		soltarParticula(Math.random() * brumaCanvas.width, base * (0.4 + Math.random() * 0.6), (Math.random() - 0.5) * 14, -8, 2.2, 1);
		particulas[i].edad = Math.random() * particulas[i].vida * 0.6;
	}
	brumaAromas.addEventListener("click", elegirAroma);
	brumaVerTodos.addEventListener("click", verAromaEnCatalogo);
	inicio.addEventListener("pointermove", (evento) => {
		if (evento.pointerType === "mouse") seguirPuntero(evento);
	});
	inicio.addEventListener("pointerleave", soltarPuntero);
	// Con el dedo se usa touchmove: a diferencia de pointermove, no se corta al desplazar la pagina.
	inicio.addEventListener("touchstart", empezarToque, { passive: true });
	inicio.addEventListener("touchmove", (evento) => seguirPuntero(evento.touches[0]), { passive: true });
	inicio.addEventListener("touchend", soltarPuntero, { passive: true });
	inicio.addEventListener("touchcancel", soltarPuntero, { passive: true });
	document.addEventListener("visibilitychange", animarBruma);
	new ResizeObserver(medirBruma).observe(inicio);
	new IntersectionObserver(([entrada]) => {
		brumaVisible = entrada.isIntersecting;
		animarBruma();
	}).observe(inicio);
}
