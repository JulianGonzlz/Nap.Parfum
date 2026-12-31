/* RECORRIDO DE LA FICHA
   Al bajar por la ficha, el frasco del logo se llena y las notas aparecen en el orden en que se sienten.
   Solo se muestra en los perfumes que tienen cargadas las tres etapas. */

const ETAPAS_RECORRIDO = [
	["salida", "Lo primero que se siente"],
	["corazon", "El corazón"],
	["fondo", "Lo que queda en la piel"],
];

let recorridoActual = null;
let frameRecorrido = 0;

function tieneRecorrido(perfume) {
	const notas = perfume.notas || {};
	return !movimientoReducido.matches &&
		ETAPAS_RECORRIDO.every(([clave]) => Array.isArray(notas[clave]) && notas[clave].length);
}

function recorridoHTML(perfume) {
	const etapas = ETAPAS_RECORRIDO.map(([clave, titulo]) => {
		const notas = perfume.notas[clave];
		return `<div class="recorrido-etapa"><h3>${titulo}</h3><ul${notas.length > 4 ? ' class="muchas"' : ""}>${notas.map((nota) => `<li>${escaparHTML(capitalizar(nota))}</li>`).join("")}</ul></div>`;
	}).join("");
	return `
		<div class="recorrido-escena">
			<div class="recorrido-foto"><div class="recorrido-zoom"></div></div>
			<div class="recorrido-textos">
				<div class="recorrido-etapa"><h2>${escaparHTML(perfume.nombre)}</h2><p>${escaparHTML(perfume.marca)}</p><p>Bajá para descubrir cómo se siente.</p></div>
				${etapas}
			</div>
			<svg class="recorrido-frasco" viewBox="0 0 80 124" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
				<defs><clipPath id="recorrido-cuerpo"><path d="M22 38Q6 38 6 54v52q0 14 14 14h40q14 0 14-14V54q0-16-16-16z"/></clipPath></defs>
				<g clip-path="url(#recorrido-cuerpo)"><path class="recorrido-liquido" d="M-80 0q20-7 40 0t40 0 40 0 40 0 40 0 40 0v100H-80z" fill="currentColor" fill-opacity="0.8" stroke="none"/></g>
				<path d="M22 38Q6 38 6 54v52q0 14 14 14h40q14 0 14-14V54q0-16-16-16zM26 3h28l6 6v9l-6 6H26l-6-6V9zM33 24v14m14-14v14"/>
			</svg>
			<button type="button" class="recorrido-precios">${perfume.precio ? "Ver precios" : "Consultar precio"}</button>
		</div>`;
}

// Se llama cada vez que se abre una ficha.
function montarRecorrido(perfume) {
	const contenedor = detalleContainer.querySelector(".recorrido");
	recorridoActual = null;
	if (!tieneRecorrido(perfume)) {
		contenedor.remove();
		return;
	}
	contenedor.innerHTML = recorridoHTML(perfume);
	contenedor.querySelector(".recorrido-zoom").append(crearRecorte(perfume, perfume.nombre, RECORTE_COMPLETO));
	contenedor.querySelector(".recorrido-precios").addEventListener("click", irAPrecios);
	recorridoActual = {
		contenedor,
		escena: contenedor.querySelector(".recorrido-escena"),
		zoom: contenedor.querySelector(".recorrido-zoom"),
		liquido: contenedor.querySelector(".recorrido-liquido"),
		etapas: [...contenedor.querySelectorAll(".recorrido-etapa")],
	};
	actualizarRecorrido();
}

// Atajo para quien ya sabe lo que quiere: salta a los botones de compra.
function irAPrecios() {
	const destino = detalleContainer.querySelector(".cart-actions").getBoundingClientRect();
	window.scrollTo({ top: destino.bottom + window.scrollY - window.innerHeight * 0.8, behavior: "smooth" });
}

function actualizarRecorrido() {
	frameRecorrido = 0;
	if (!recorridoActual || vistaActual !== "detalle") return;
	const { contenedor, escena, zoom, liquido, etapas } = recorridoActual;
	const caja = contenedor.getBoundingClientRect();
	const recorrible = caja.height - escena.offsetHeight;
	const avance = recorrible > 0 ? Math.min(1, Math.max(0, -caja.top / recorrible)) : 0;
	const posicion = avance * (etapas.length - 1);
	etapas.forEach((etapa, indice) => {
		const distancia = posicion - indice;
		const opacidad = Math.min(1, Math.max(0, 1 - (Math.abs(distancia) - 0.22) / 0.26));
		etapa.style.opacity = opacidad;
		etapa.style.visibility = opacidad ? "visible" : "hidden";
		etapa.style.transform = `translateY(${-distancia * 70}px)`;
	});
	zoom.style.transform = `translate(-50%, -50%) scale(${1.22 - avance * 0.22})`;
	liquido.setAttribute("transform", `translate(${avance * 80} ${122 - avance * 74})`);
}

function programarRecorrido() {
	if (recorridoActual && !frameRecorrido) frameRecorrido = requestAnimationFrame(actualizarRecorrido);
}

window.addEventListener("scroll", programarRecorrido, { passive: true });
window.addEventListener("resize", programarRecorrido);
