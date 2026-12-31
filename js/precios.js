/* PRECIOS DESDE LA PLANILLA DE GOOGLE
   Los precios se leen de la planilla cada vez que se abre el sitio: cambiar uno ahi lo cambia aca.
   Solo cuentan las filas con ESTADO "Actualizado". Lo que este vacio o pendiente, o si la planilla
   no responde, usa los precios de respaldo guardados en data/perfumes.json. */

// "Precios web": copia publica, solo con los precios, de la planilla privada donde se cargan.
const PLANILLA_ID = "1hMmbBl0ez-33A_86rCrvTv2ykqFruoR5WFowcO7h2xo";
const PLANILLA_HOJA = "0";
const PLANILLA_RANGO = "A1:G"; // la fila 1 tiene los titulos
// Numero, perfume, estado, precio de venta, decant 5ml, decant 10ml y stock del frasco.
const PLANILLA_CONSULTA = "select A, B, C, D, E, F, G where A is not null";
const PLANILLA_TITULOS = [/#/, /perfume/i, /estado/i, /venta/i, /decant 5\s*ml/i, /decant 10\s*ml/i, /stock/i];
const PLANILLA_ESPERA = 4000;
// Un valor menor es un error de carga (59.800 escrito con punto se guarda como 59,8).
const PRECIO_MINIMO = 1000;

// Devuelve las filas de la planilla, o null si no se pudo leer.
async function leerPlanilla() {
	const control = new AbortController();
	const espera = setTimeout(() => control.abort(), PLANILLA_ESPERA);
	try {
		const direccion = `https://docs.google.com/spreadsheets/d/${PLANILLA_ID}/gviz/tq?gid=${PLANILLA_HOJA}&range=${PLANILLA_RANGO}&headers=1&tqx=out:json&tq=${encodeURIComponent(PLANILLA_CONSULTA)}`;
		const respuesta = await fetch(direccion, { signal: control.signal, cache: "no-store" });
		if (!respuesta.ok) throw new Error("La planilla no respondio");
		// La respuesta trae los datos envueltos en una llamada a funcion: se toma solo el objeto.
		const texto = await respuesta.text();
		const { table } = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1));
		// Si alguien mueve las columnas, es mejor usar el respaldo que mostrar precios cambiados.
		if (!PLANILLA_TITULOS.every((titulo, indice) => titulo.test(table.cols[indice].label))) {
			throw new Error("Las columnas de la planilla cambiaron");
		}
		return table.rows.map(({ c }) => ({
			id: Number(c[0].v),
			clave: claveDeNombre(c[1]?.v),
			actualizado: /^\s*actualizado/i.test(c[2]?.v ?? ""),
			precios: [c[3], c[4], c[5]].map(leerPrecio),
			sinStock: leerSinStock(c[6]),
		}));
	} catch (error) {
		console.warn("Se usan los precios de respaldo:", error.message);
		return null;
	} finally {
		clearTimeout(espera);
	}
}

// Una celda vacia o con un valor invalido cuenta como "sin cargar" (0).
function leerPrecio(celda) {
	const precio = Math.round(Number(celda?.v ?? 0));
	return Number.isFinite(precio) && precio >= PRECIO_MINIMO ? precio : 0;
}

// Hay stock solo si la planilla tiene un numero mayor que 0. Una celda vacia es sin stock.
function leerSinStock(celda) {
	return !(Number(celda?.v) > 0);
}

// Solo letras: asi no importan los numeros, los espacios ni las mayusculas del nombre.
function claveDeNombre(nombre) {
	return String(nombre ?? "").normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");
}

// El numero de la planilla es la posicion de la fila y cambia al ordenar o insertar. Por eso primero se
// busca por nombre ("claveExcel") y el numero ("idExcel") solo sirve si a esa fila le cambiaron el nombre.
function aplicarPrecios(lista, filas) {
	if (!filas) return;
	const porClave = new Map(filas.map((fila) => [fila.clave, fila]));
	const porId = new Map(filas.map((fila) => [fila.id, fila]));
	const claves = new Set(lista.map((perfume) => perfume.claveExcel));
	lista.forEach((perfume) => {
		if (!perfume.claveExcel) return;
		let fila = porClave.get(perfume.claveExcel);
		if (!fila) {
			fila = porId.get(perfume.idExcel);
			if (fila && claves.has(fila.clave)) return;
		}
		if (!fila) return;
		// El stock vale siempre; los precios, solo si la fila esta actualizada.
		perfume.stock = !fila.sinStock;
		if (!fila.actualizado) return;
		const [sellado, precio5ml, precio10ml] = fila.precios;
		if (sellado) perfume.precio = sellado;
		const decant = {
			precio5ml: precio5ml || perfume.decant.precio5ml,
			precio10ml: precio10ml || perfume.decant.precio10ml,
		};
		// Un decant de 5ml que cuesta lo mismo o mas que el de 10ml es un precio cargado en la columna equivocada.
		if (decant.precio10ml && decant.precio5ml >= decant.precio10ml) return;
		perfume.decant = { disponible: Boolean(decant.precio5ml || decant.precio10ml), ...decant };
	});
}
