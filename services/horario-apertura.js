// Horario de apertura del negocio, calculado a partir de los horarios de los
// profesionales: está abierto cuando trabaja al menos uno. Así la web nunca
// muestra un horario distinto del que ofrece la agenda.
const DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];
const NOMBRES = { lun: "Lunes", mar: "Martes", mie: "Miércoles", jue: "Jueves", vie: "Viernes", sab: "Sábado", dom: "Domingo" };
const SCHEMA = { lun: "Monday", mar: "Tuesday", mie: "Wednesday", jue: "Thursday", vie: "Friday", sab: "Saturday", dom: "Sunday" };

const aMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Une los tramos de todos los profesionales: { lun: [["09:30","14:00"], ...], ... } (días cerrados: []). */
function tramosPorDia(profesionales) {
  const resultado = {};
  for (const dia of DIAS) {
    const rangos = profesionales
      .flatMap((p) => (p.horario && p.horario[dia]) || [])
      .map((t) => [aMin(t.slice(0, 5)), aMin(t.slice(6, 11))])
      .sort((a, b) => a[0] - b[0]);
    const unidos = [];
    for (const [desde, hasta] of rangos) {
      const ultimo = unidos.at(-1);
      if (ultimo && desde <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], hasta);
      else unidos.push([desde, hasta]);
    }
    resultado[dia] = unidos.map(([d, h]) => [aHora(d), aHora(h)]);
  }
  return resultado;
}

// "09:30" → "9:30"
const horaCorta = (h) => h.replace(/^0/, "");

/** Filas para mostrar, agrupando días seguidos con el mismo horario: [{ dias: "Lunes a viernes", horas: "9:30–14:00 y 16:30–20:00" }]. */
function filasHorario(profesionales) {
  const tramos = tramosPorDia(profesionales);
  const texto = (dia) => tramos[dia].length ? tramos[dia].map(([d, h]) => `${horaCorta(d)}–${horaCorta(h)}`).join(" y ") : "Cerrado";
  const grupos = [];
  for (const dia of DIAS) {
    const t = texto(dia);
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.horas === t) ultimo.hasta = dia;
    else grupos.push({ desde: dia, hasta: dia, horas: t });
  }
  return grupos.map(({ desde, hasta, horas }) => {
    const seguidos = DIAS.indexOf(hasta) - DIAS.indexOf(desde);
    const dias = seguidos === 0 ? NOMBRES[desde]
      : seguidos === 1 ? `${NOMBRES[desde]} y ${NOMBRES[hasta].toLowerCase()}`
      : `${NOMBRES[desde]} a ${NOMBRES[hasta].toLowerCase()}`;
    return { dias, horas };
  });
}

/** openingHoursSpecification de schema.org. */
function horarioSchema(profesionales) {
  const tramos = tramosPorDia(profesionales);
  return DIAS.flatMap((dia) => tramos[dia].map(([opens, closes]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: SCHEMA[dia], opens, closes })));
}

module.exports = { tramosPorDia, filasHorario, horarioSchema };
