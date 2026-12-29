/* HEADER Y NAVEGACIÓN
   Gestiona la visibilidad del header según scroll y drawers, y la navegación entre vistas. */

// Decide la visibilidad del encabezado considerando a la vez el scroll y los drawers.
// Mientras se escribe en el buscador queda visible, aunque la pagina baje hasta los resultados.
function actualizarVisibilidadHeader() {
	const hayDrawerAbierto = menuLateral.classList.contains("abierto") || carrito.classList.contains("abierto");
	const buscando = document.activeElement === searchInput;
	header.classList.toggle("header-oculto", hayDrawerAbierto || (scrollHaciaAbajo && !buscando));
}

// Registra la direccion del scroll y delega la visibilidad en una sola funcion.
function actualizarHeaderAlScrollear() {
	const posicionActual = window.scrollY;
	if (posicionActual > ultimaPosicionScroll && posicionActual > 0) {
		scrollHaciaAbajo = true;
	} else if (posicionActual < ultimaPosicionScroll) {
		scrollHaciaAbajo = false;
	}
	ultimaPosicionScroll = posicionActual;
	frameScrollPendiente = false;
	actualizarVisibilidadHeader();
}

// Programa una sola lectura del scroll por frame para mantener fluida la pagina.
function manejarScroll() {
	if (!frameScrollPendiente) {
		frameScrollPendiente = true;
		window.requestAnimationFrame(actualizarHeaderAlScrollear);
	}
	clearTimeout(temporizadorHeader);
	temporizadorHeader = setTimeout(() => {
		scrollHaciaAbajo = false;
		actualizarVisibilidadHeader();
	}, 150);
}

// Vuelve a la vista de inicio y cierra el carrito
function volverAlInicio() {
	cerrarCarrito();
	sincronizarURL(cambiarVista("inicio"));
}

// Deja una sola respuesta abierta a la vez. Si al cerrarse la anterior la pregunta elegida
// queda tapada por el encabezado, se acomoda la pagina para que se siga viendo.
function manejarPreguntaAbierta(evento) {
	const abierta = evento.target;
	if (!abierta.open) return;
	preguntasFrecuentes.querySelectorAll(".faq-item[open]").forEach((pregunta) => {
		if (pregunta !== abierta) pregunta.open = false;
	});
	setTimeout(() => {
		const falta = abierta.getBoundingClientRect().top - header.offsetHeight - 12;
		if (!abierta.open || falta >= 0) return;
		const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		window.scrollBy({ top: falta, behavior: suave ? "smooth" : "auto" });
	}, 400);
}

// Muestra solo la pantalla de preguntas frecuentes, se abre con la direccion ?vista=faq.
function abrirPreguntasFrecuentes() {
	cerrarMenu();
	sincronizarURL(cambiarVista("faq"));
}

// Vuelve al inicio desde el menu lateral: cierra el drawer y sube la vista
function manejarClickInicioMenu() {
	cerrarMenu();
	volverAlInicio();
	window.scrollTo({ top: 0, behavior: "smooth" });
}

// Maneja el click en el logo para volver al inicio con scroll suave
function manejarClickLogo(evento) {
	evento.preventDefault();
	if (vistaActual !== "inicio") {
		volverAlInicio();
	}
	window.scrollTo({ top: 0, behavior: "smooth" });
}
