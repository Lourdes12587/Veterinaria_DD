// Emails: datos de la mascota y email de reseña (sin red ni base).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const plantillas = require("../services/plantillas-email");
const { filasMascota } = require("../services/mascota");
const { validar } = require("../config/negocio");

const negocio = {
  slug: "prueba", nombre: "Prueba", telefono: "600", zonaHoraria: "Europe/Madrid", cancelacionMinimaHoras: 12, etiquetaDemo: false,
  enlaceResenasGoogle: "https://g.page/r/abc/review",
  servicios: [{ id: "consulta", nombre: "Consulta", minutos: 30, precio: 40 }],
  profesionales: [{ id: "laura", nombre: "Laura" }],
};
const cita = {
  id: 1, servicio: "consulta", profesional: "laura", inicio: new Date("2027-03-01T10:00:00Z"), cliente_nombre: "Ana",
  mascota_nombre: "<b>Mora</b>", mascota_especie: "gato", mascota_raza: "Siamés", mascota_edad: "2 años", motivo: "Revisión",
};
const antigua = { ...cita, mascota_nombre: null, mascota_especie: null, mascota_raza: null, mascota_edad: null, motivo: null };

test("la confirmación y el cambio muestran los datos de la mascota, escapados en el HTML", () => {
  for (const m of [plantillas.confirmacion(negocio, cita, "t"), plantillas.cambio(negocio, cita, "t", cita)]) {
    for (const x of ["Especie: Gato", "Raza: Siamés", "Edad: 2 años", "Motivo: Revisión"]) assert.ok(m.text.includes(x), x);
    assert.ok(m.html.includes("&lt;b&gt;Mora&lt;/b&gt;"));
    assert.ok(!m.html.includes("<b>Mora"));
  }
});

test("una cita antigua sin mascota no deja líneas vacías", () => {
  assert.deepEqual(filasMascota(antigua), []);
  assert.ok(!plantillas.confirmacion(negocio, antigua, "t").text.includes("Mascota"));
});

test("el email de reseña lleva el botón y termina con la baja", () => {
  const m = plantillas.resena(negocio, cita);
  assert.ok(m.html.includes('href="https://g.page/r/abc/review"'));
  assert.ok(m.text.endsWith("Si no quieres recibir este tipo de emails, responde a este mensaje con la palabra BAJA."));
});

test("enlaceResenasGoogle: vacío o https", () => {
  const falla = (v) => validar({ enlaceResenasGoogle: v }).some((e) => e.includes("enlaceResenasGoogle"));
  assert.equal(falla(""), false);
  assert.equal(falla("https://g.page/r/abc/review"), false);
  assert.equal(falla("javascript:alert(1)"), true);
  assert.equal(falla("http://example.com"), true);
});
