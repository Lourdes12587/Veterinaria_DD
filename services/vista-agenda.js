// Datos que necesita la vista del selector de cita (servicio, profesional,
// días y horas). Lo usan la portada y la página de cambiar cita.
// Nunca incluye calendarId ni emailNegocio.
const { DateTime } = require("luxon");
const { calcularHuecos, calcularDias, fechasVisibles } = require("./disponibilidad");
const { candidatos, citasEntre } = require("./citas");
const fmt = require("./formato");
const calendario = require("./calendario");

function crearModeloReserva(negocio) {
  const zona = negocio.zonaHoraria;
  const servicioDe = (id) => negocio.servicios.find((s) => s.id === id);
  const profesionalDe = (id) => negocio.profesionales.find((p) => p.id === id);

  /**
   * @param {object} [o.seleccion]  { servicio, profesional, fecha, inicio } que llegan del cliente (sin validar).
   * @param {object} [o.valores]    Datos ya escritos por el cliente, para no borrarlos.
   * @param {string} [o.error]
   * @param {string} [o.servicioFijo]  Solo se ofrece este servicio (al cambiar una cita).
   * @param {number} [o.excluirId]     Cita que no cuenta como ocupada (la que se está cambiando).
   * @param {object} [o.ignorarEvento] { profesional, inicio, fin } de su evento en Google.
   */
  return async function modeloReserva({ seleccion = {}, valores = {}, error = null, servicioFijo = null, excluirId = null, ignorarEvento = null } = {}) {
    // Primero la categoría (si el negocio las tiene), luego el servicio de esa categoría.
    // Si llegan una categoría y un servicio de otra (sin JavaScript, al cambiar de
    // categoría el servicio anterior sigue marcado), manda la categoría.
    const categorias = negocio.categorias || [];
    let servicio = servicioDe(servicioFijo) || servicioDe(seleccion.servicio);
    let categoria = categorias.find((c) => c.id === seleccion.categoria);
    if (!servicioFijo && categoria && servicio && servicio.categoria !== categoria.id) servicio = null;
    if (!categoria && categorias.length) categoria = categorias.find((c) => servicio && c.id === servicio.categoria) || categorias[0];
    if (!servicio) servicio = negocio.servicios.find((s) => !categoria || s.categoria === categoria.id) || negocio.servicios[0];

    const pros = candidatos(negocio, servicio.id);
    // Con un solo profesional no se ofrece "Cualquiera": se muestra directamente quién atiende.
    const porDefecto = pros.length === 1 ? pros[0].id : "cualquiera";
    const profesional = pros.some((p) => p.id === seleccion.profesional) ? seleccion.profesional : porDefecto;
    const ofrecidos = servicioFijo ? [servicio] : negocio.servicios.filter((s) => !categoria || s.categoria === categoria.id);
    const modelo = {
      categorias: servicioFijo ? [] : categorias.map(({ id, nombre, icono, detalle }) => ({ id, nombre, icono: icono || "", detalle: detalle || "" })),
      servicios: ofrecidos.map(({ id, nombre, minutos, precio }) => ({ id, nombre, minutos, precio: fmt.precio(precio) })),
      profesionales: pros.map(({ id, nombre }) => ({ id, nombre })),
      seleccion: { categoria: categoria ? categoria.id : null, servicio: servicio.id, profesional, fecha: null, inicio: null },
      dias: [],
      huecos: [],
      valores,
      error,
      caida: false,
      resumen: `${servicio.nombre} · ${servicio.minutos} min · ${fmt.precio(servicio.precio)}. Elige día y hora.`,
    };

    const ahora = new Date();
    const fechas = fechasVisibles(negocio, ahora);
    const desde = DateTime.fromISO(fechas[0], { zone: zona });
    const hasta = DateTime.fromISO(fechas.at(-1), { zone: zona }).plus({ days: 1 });
    const ids = candidatos(negocio, servicio.id, profesional).map((p) => p.id);
    let citas;
    let bloqueos;
    try {
      [citas, bloqueos] = await Promise.all([
        citasEntre({ negocio, profesionales: ids, desde: desde.toJSDate(), hasta: hasta.toJSDate(), excluirId }),
        calendario.bloqueosParaMostrar(negocio, { profesionales: ids, desde: desde.toJSDate(), hasta: hasta.toJSDate(), ignorar: ignorarEvento }),
      ]);
    } catch (e) {
      console.error("Error al leer citas:", e.code || e.message);
      modelo.caida = true;
      modelo.error = error || "La agenda no está disponible ahora mismo. Inténtalo más tarde.";
      return modelo;
    }

    const base = { negocio, servicioId: servicio.id, profesionalId: profesional, citas, bloqueos, ahora };
    modelo.dias = calcularDias(base).map((d) => ({ ...d, etiqueta: fmt.etiquetaDia(d.fecha, zona) }));
    const libres = modelo.dias.filter((d) => d.disponible).map((d) => d.fecha);
    const fecha = libres.includes(seleccion.fecha) ? seleccion.fecha : libres[0] || null;
    modelo.seleccion.fecha = fecha;
    if (fecha) {
      modelo.huecos = calcularHuecos({ ...base, fecha }).map(({ hora, inicio }) => ({ hora, inicio }));
      if (modelo.huecos.some((h) => h.inicio === seleccion.inicio)) {
        modelo.seleccion.inicio = seleccion.inicio;
        const quien = profesional === "cualquiera" ? "" : ` con ${profesionalDe(profesional).nombre}`;
        modelo.resumen = `${servicio.nombre}${quien}, el ${fmt.fechaLarga(seleccion.inicio, zona)} a las ${fmt.hora(seleccion.inicio, zona)}. ${servicio.minutos} min · ${fmt.precio(servicio.precio)}.`;
      }
    }
    return modelo;
  };
}

module.exports = { crearModeloReserva };
