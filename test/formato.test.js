const { test } = require("node:test");
const assert = require("node:assert/strict");
const { nombrePropio } = require("../services/formato");

test("nombrePropio pone mayúsculas iniciales", () => {
  for (const [entra, sale] of [
    ["lourdes ortiz", "Lourdes Ortiz"],
    ["LOURDES ORTIZ", "Lourdes Ortiz"],
    ["  ángela   de la cruz ", "Ángela de la Cruz"],
    ["ana-maría o'brien", "Ana-María O'Brien"],
    ["Ana McCoy", "Ana McCoy"],
    ["", ""],
    [null, ""],
  ]) assert.equal(nombrePropio(entra), sale);
});

test("EMAIL_NEGOCIO manda sobre el JSON y vacío no cambia nada", () => {
  const { cargarNegocio } = require("../config/negocio");
  const previo = process.env.EMAIL_NEGOCIO;
  try {
    process.env.EMAIL_NEGOCIO = "";
    const delJson = cargarNegocio("dog-dd").completo.emailNegocio;
    process.env.EMAIL_NEGOCIO = "otro@example.com";
    const n = cargarNegocio("dog-dd");
    assert.equal(n.completo.emailNegocio, "otro@example.com");
    assert.notEqual(delJson, "otro@example.com");
    assert.ok(!JSON.stringify(n.publico).includes("otro@example.com"));
  } finally {
    if (previo === undefined) delete process.env.EMAIL_NEGOCIO;
    else process.env.EMAIL_NEGOCIO = previo;
  }
});
