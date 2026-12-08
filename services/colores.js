// Colores de la web y de los emails. Cada negocio pone los suyos en "colores"
// de config/negocios/<slug>.json; el resto (texto de los botones, grises…) se
// calcula aquí para que siempre se lea bien (WCAG AA: contraste de 4,5 o más).
const POR_DEFECTO = { principal: "#2F6F5E", acento: "#F2A65A", fondo: "#F7F5F0", texto: "#1E2A26" };
const HEX = /^#[0-9a-fA-F]{6}$/;
const AA = 4.5;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminancia = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// Contraste WCAG entre dos colores, de 1 a 21.
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
// mezclar(a, b, 0.1) = 90 % de a y 10 % de b.
function mezclar(a, b, parte) {
  const [x, y] = [rgb(a), rgb(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * parte).toString(16).padStart(2, "0")).join("");
}
// El primer candidato legible sobre ese color; si ninguno, blanco o negro (uno siempre llega).
function legible(sobre, candidatos) {
  const mejor = [...candidatos].sort((a, b) => contraste(b, sobre) - contraste(a, sobre))[0];
  if (contraste(mejor, sobre) >= AA) return mejor;
  return contraste("#ffffff", sobre) >= contraste("#000000", sobre) ? "#ffffff" : "#000000";
}

function paleta(colores = {}) {
  const { principal, acento, fondo, texto } = { ...POR_DEFECTO, ...colores };
  const superficie = mezclar(fondo, texto, 0.08);
  // Texto secundario: el más suave que aún se lee sobre el fondo y sobre los campos.
  let suave = texto;
  for (let p = 0.3; p > 0; p -= 0.05) {
    const c = mezclar(texto, fondo, p);
    if (contraste(c, superficie) >= AA && contraste(c, fondo) >= AA) {
      suave = c;
      break;
    }
  }
  return {
    principal,
    acento,
    fondo,
    texto,
    superficie,
    superficieActiva: mezclar(fondo, texto, 0.15),
    suave,
    sobrePrincipal: legible(principal, [fondo, texto]),
    sobreAcento: legible(acento, [texto, fondo]),
    // El color principal usado como letra sobre el fondo, si se lee.
    principalTexto: contraste(principal, fondo) >= AA ? principal : texto,
    esquema: luminancia(fondo) > 0.18 ? "light" : "dark",
  };
}

// Variables para la web: se incluyen en la cabecera de cada página.
function variablesCss(colores) {
  const guiones = (k) => k.replace(/[A-Z]/g, (l) => "-" + l.toLowerCase());
  return `:root{${Object.entries(paleta(colores)).map(([k, v]) => `--${guiones(k)}:${v}`).join(";")}}`;
}

function validarColores(colores) {
  if (colores === undefined) return [];
  if (typeof colores !== "object" || colores === null || Array.isArray(colores)) return ['"colores" debe ser un objeto.'];
  const errores = [];
  for (const [k, v] of Object.entries(colores)) {
    if (!(k in POR_DEFECTO)) errores.push(`"colores.${k}" no existe. Usa: ${Object.keys(POR_DEFECTO).join(", ")}.`);
    else if (typeof v !== "string" || !HEX.test(v)) errores.push(`"colores.${k}" debe ser un color como "#2F6F5E".`);
  }
  if (!errores.length) {
    const { fondo, texto } = { ...POR_DEFECTO, ...colores };
    // Con 7 queda margen para los campos y el texto secundario.
    if (contraste(fondo, texto) < 7) errores.push(`"colores": el texto ${texto} no se lee bien sobre el fondo ${fondo} (contraste ${contraste(fondo, texto).toFixed(1)}; mínimo 7).`);
  }
  return errores;
}

module.exports = { POR_DEFECTO, AA, contraste, paleta, variablesCss, validarColores };
