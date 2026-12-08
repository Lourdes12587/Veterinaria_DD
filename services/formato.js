// Textos de fechas y precios en español de España, en la zona del negocio.
const { DateTime } = require("luxon");

const capitalizar = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const enZona = (d, zona) => DateTime.fromJSDate(new Date(d), { zone: zona }).setLocale("es");

// "Lun 9 nov" para los botones de día.
const etiquetaDia = (fecha, zona) => capitalizar(DateTime.fromISO(fecha, { zone: zona }).setLocale("es").toFormat("ccc d LLL").replace(".", ""));
// "lunes 9 de noviembre"
const fechaLarga = (d, zona) => enZona(d, zona).toFormat("cccc d 'de' LLLL");
// "11:45"
const hora = (d, zona) => enZona(d, zona).toFormat("HH:mm");
// "40 €", o "Gratis" si es 0
const precio = (n) => Number(n) === 0 ? "Gratis" : `${Number(n).toLocaleString("es-ES")} €`;

// "lourdes ortiz" o "LOURDES ORTIZ" → "Lourdes Ortiz", solo para mostrar.
// Si ya mezcla mayúsculas y minúsculas ("Ana McCoy"), solo asegura las iniciales.
const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y", "e", "i"]);
function nombrePropio(t) {
  const nombre = String(t ?? "").trim().replace(/\s+/g, " ");
  const base = nombre === nombre.toLocaleUpperCase("es") ? nombre.toLocaleLowerCase("es") : nombre;
  return base
    .split(" ")
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.replace(/(^|[-'’])(\p{L})/gu, (_, sep, letra) => sep + letra.toLocaleUpperCase("es"))))
    .join(" ");
}

module.exports = { etiquetaDia, fechaLarga, hora, precio, capitalizar, nombrePropio };
