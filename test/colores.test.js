// Colores: contraste WCAG AA, valores por defecto y validación.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { POR_DEFECTO, AA, contraste, paleta, variablesCss, validarColores } = require("../services/colores");

const pares = (p) => [
  ["texto", "fondo"], ["texto", "superficie"], ["texto", "superficieActiva"], ["suave", "fondo"], ["suave", "superficie"],
  ["sobrePrincipal", "principal"], ["sobreAcento", "acento"], ["principalTexto", "fondo"],
].map(([a, b]) => [`${a} sobre ${b}`, contraste(p[a], p[b])]);

const dir = path.join(__dirname, "../config/negocios");
for (const f of fs.readdirSync(dir)) {
  test(`${f}: todos los textos cumplen AA`, () => {
    const { colores } = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    assert.deepEqual(validarColores(colores), []);
    for (const [nombre, c] of pares(paleta(colores))) assert.ok(c >= AA, `${nombre}: ${c.toFixed(2)}`);
  });
}

test("otras paletas (oscura y de colores difíciles) también cumplen AA", () => {
  for (const colores of [{ principal: "#f5c230", acento: "#f5c230", fondo: "#121110", texto: "#f2f1ee" }, { principal: "#808080", acento: "#777777" }]) {
    for (const [nombre, c] of pares(paleta(colores))) assert.ok(c >= AA, `${nombre}: ${c.toFixed(2)}`);
  }
});

test("el contraste es el de WCAG", () => {
  assert.equal(contraste("#000000", "#ffffff").toFixed(2), "21.00");
  assert.equal(contraste("#777777", "#ffffff").toFixed(2), "4.48");
});

test("los colores que faltan usan el valor por defecto", () => {
  assert.equal(paleta().principal, POR_DEFECTO.principal);
  const p = paleta({ acento: "#112233" });
  assert.equal(p.acento, "#112233");
  assert.equal(p.fondo, POR_DEFECTO.fondo);
});

test("se rechazan colores no válidos, desconocidos o ilegibles", () => {
  assert.deepEqual(validarColores(undefined), []);
  assert.equal(validarColores({ principal: "red;}body{display:none" }).length, 1);
  assert.equal(validarColores({ otro: "#112233" }).length, 1);
  assert.equal(validarColores({ fondo: "#888888", texto: "#999999" }).length, 1);
});

test("inicio.css no tiene colores a mano y todas sus variables existen", () => {
  const css = fs.readFileSync(path.join(__dirname, "../public/css/inicio.css"), "utf8");
  assert.equal(css.match(/#[0-9a-f]{3,8}\b|rgba?\(/i), null);
  const definidas = new Set([...(css + variablesCss()).matchAll(/(--[a-z-]+)\s*:/g)].map((m) => m[1]));
  const locales = new Set(["--i", "--d"]); // se ponen en el HTML
  for (const [, v] of css.matchAll(/var\((--[a-z-]+)/g)) assert.ok(definidas.has(v) || locales.has(v), v);
});
