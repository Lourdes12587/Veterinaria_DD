// Email para pedir una reseña en Google, con node-cron cada 15 minutos.
//
// Se envía a todas las citas confirmadas que terminaron hace entre 2 y 3 horas
// y aún no lo han recibido. A todos los clientes por igual: las normas de Google
// prohíben preguntar antes si quedaron contentos y filtrar.
// Sin "enlaceResenasGoogle" en el JSON del negocio no se envía nada.
const cron = require("node-cron");
const db = require("../config/db");
const { enviarEmail } = require("./email");
const plantillas = require("./plantillas-email");
const { registrarEvento } = require("./eventos");

const HORA = 3600 * 1000;

async function enviarResenas(negocio, ahora = new Date()) {
  if (!negocio.enlaceResenasGoogle) return { saltado: true, revisadas: 0, enviados: 0, fallidos: 0 };
  // Candado para que dos procesos no envíen el mismo email (como en recordatorios.js).
  const nombre = `agenda:resenas:${negocio.slug}`;
  const conexion = await db.getConnection();
  try {
    const [[{ ok }]] = await conexion.query("SELECT GET_LOCK(?, 0) AS ok", [nombre]);
    if (ok !== 1) return { saltado: true, revisadas: 0, enviados: 0, fallidos: 0 };
    try {
      const [citas] = await conexion.query(
        `SELECT * FROM citas
          WHERE negocio = ? AND estado = 'confirmada' AND resena_enviada_at IS NULL
            AND fin >= ? AND fin <= ?
          ORDER BY fin`,
        [negocio.slug, new Date(ahora.getTime() - 3 * HORA), new Date(ahora.getTime() - 2 * HORA)],
      );
      let enviados = 0;
      let fallidos = 0;
      for (const cita of citas) {
        try {
          await enviarEmail({ to: cita.cliente_email, replyTo: negocio.emailNegocio, ...plantillas.resena(negocio, cita) });
        } catch (e) {
          fallidos++;
          console.error(`Cita #${cita.id}: error_email (reseña): ${e.message}`);
          await registrarEvento(cita.id, "error_email", { contexto: "reseña", mensaje: e.message });
          continue;
        }
        const [u] = await conexion.query("UPDATE citas SET resena_enviada_at = ? WHERE id = ? AND resena_enviada_at IS NULL", [new Date(), cita.id]);
        if (u.affectedRows === 1) {
          enviados++;
          await registrarEvento(cita.id, "resena");
        }
      }
      return { saltado: false, revisadas: citas.length, enviados, fallidos };
    } finally {
      await conexion.query("DO RELEASE_LOCK(?)", [nombre]).catch(() => conexion.destroy());
    }
  } finally {
    conexion.release();
  }
}

function iniciarResenas(negocio) {
  if (!negocio.enlaceResenasGoogle) return null;
  const vuelta = async () => {
    try {
      const r = await enviarResenas(negocio);
      if (r.revisadas) console.log(`Reseñas: ${r.enviados} enviadas, ${r.fallidos} fallidas.`);
    } catch (e) {
      console.error("Reseñas: no se pudieron revisar:", e.code || e.message);
    }
  };
  const tarea = cron.schedule("*/15 * * * *", vuelta);
  vuelta();
  return tarea;
}

module.exports = { enviarResenas, iniciarResenas };
