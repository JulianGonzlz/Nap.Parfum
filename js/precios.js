/* PRECIOS DESDE LA PLANILLA DE GOOGLE
   Los precios se leen de la planilla cada vez que se abre el sitio: cambiar uno ahi lo cambia aca.
   Cada perfume se une por "idExcel" (data/perfumes.json) con la columna A de la planilla.
   Si la planilla no responde, quedan los precios de respaldo guardados en data/perfumes.json. */

const PLANILLA_ID = "1UKXg5adn-9pGw_htk2BE-fjWba1k6clohJXtXpblwug";
// Solo se piden el ID y los tres precios: sellado, decant 5ml y decant 10ml.
const PLANILLA_CONSULTA = "select A, C, D, E where A is not null";
const PLANILLA_TITULOS = [/venta/i, /5\s*ml/i, /10\s*ml/i];
const PLANILLA_ESPERA = 4000;
// Un valor menor es un error de carga (59.800 escrito con punto se guarda como 59,8).
const PRECIO_MINIMO = 1000;

// Devuelve un Map de ID a [sellado, decant 5ml, decant 10ml], o null si no se pudo leer la planilla.
async function leerPlanilla() {
	const control = new AbortController();
	const espera = setTimeout(() => control.abort(), PLANILLA_ESPERA);
	try {
		const direccion = `https://docs.google.com/spreadsheets/d/${PLANILLA_ID}/gviz/tq?gid=0&headers=1&tqx=out:json&tq=${encodeURIComponent(PLANILLA_CONSULTA)}`;
		const respuesta = await fetch(direccion, { signal: control.signal, cache: "no-store" });
		if (!respuesta.ok) throw new Error("La planilla no respondio");
		// La respuesta trae los datos envueltos en una llamada a funcion: se toma solo el objeto.
		const texto = await respuesta.text();
		const { table } = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1));
		// Si alguien mueve las columnas, es mejor usar el respaldo que mostrar precios cambiados.
		if (!PLANILLA_TITULOS.every((titulo, indice) => titulo.test(table.cols[indice + 1].label))) {
			throw new Error("Las columnas de la planilla cambiaron");
		}
		const precios = new Map(table.rows.map(({ c }) => [Number(c[0].v), c.slice(1, 4).map(leerPrecio)]));
		return precios.size ? precios : null;
	} catch (error) {
		console.warn("Se usan los precios de respaldo:", error.message);
		return null;
	} finally {
		clearTimeout(espera);
	}
}

// Una celda vacia o con un valor invalido cuenta como "sin precio" (0) y el sitio ofrece consultarlo.
function leerPrecio(celda) {
	const precio = Math.round(Number(celda ? celda.v : 0));
	return Number.isFinite(precio) && precio >= PRECIO_MINIMO ? precio : 0;
}

// "excelSinActualizar" guarda los precios que en la planilla estaban sin pintar (todavia no valen):
// se ignoran hasta que alguno cambie.
function aplicarPrecios(lista, precios) {
	if (!precios) return;
	lista.forEach((perfume) => {
		const fila = precios.get(perfume.idExcel);
		if (!fila || String(fila) === String(perfume.excelSinActualizar)) return;
		const [sellado, precio5ml, precio10ml] = fila;
		perfume.precio = sellado;
		perfume.decant = { disponible: Boolean(precio5ml || precio10ml), precio5ml, precio10ml };
	});
}
