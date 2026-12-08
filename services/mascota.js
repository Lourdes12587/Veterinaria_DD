// Datos de la mascota de una cita, para los emails, n8n y Google Calendar.
const ESPECIES = { perro: "Perro", gato: "Gato", otro: "Otro" };

// Fila de la tabla citas → [["Mascota", "Mora"], …], sin los datos vacíos
// (las citas antiguas no los tienen).
function filasMascota(cita) {
  return [
    ["Mascota", cita.mascota_nombre],
    ["Especie", ESPECIES[cita.mascota_especie]],
    ["Raza", cita.mascota_raza],
    ["Edad", cita.mascota_edad],
    ["Motivo", cita.motivo],
  ].filter(([, v]) => v);
}

module.exports = { ESPECIES, filasMascota };
