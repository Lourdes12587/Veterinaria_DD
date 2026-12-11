// Datos para compartir la web (Open Graph) y para Google (schema.org LocalBusiness).
// Reciben la versión pública del negocio: nunca incluyen calendarId ni emailNegocio.
// Las reseñas de ejemplo NO van aquí: Google no permite marcar reseñas que no son reales.
const { horarioSchema } = require("./horario-apertura");

const quitarBarra = (u) => (u || "").replace(/\/+$/, "");

function urlImagen(publico) {
  const base = quitarBarra(publico.url);
  if (!base || !publico.imagenCompartir) return "";
  return `${base}/resources/img/${encodeURIComponent(publico.imagenCompartir)}`;
}

function descripcion(publico) {
  const donde = publico.direccion && publico.direccion.ciudad ? ` en ${publico.direccion.ciudad}` : "";
  return `${publico.nombre}: ${(publico.subtitulo || "").toLowerCase()}${donde}. Pide cita online a cualquier hora.`;
}

/** Metaetiquetas Open Graph y Twitter: [{ property | name, content }]. */
function metaCompartir(publico) {
  const titulo = publico.subtitulo ? `${publico.nombre} | ${publico.subtitulo}` : publico.nombre;
  const url = quitarBarra(publico.url);
  const imagen = urlImagen(publico);
  const meta = [
    { property: "og:type", content: "website" },
    { property: "og:locale", content: "es_ES" },
    { property: "og:site_name", content: publico.nombre },
    { property: "og:title", content: titulo },
    { property: "og:description", content: descripcion(publico) },
  ];
  if (url) meta.push({ property: "og:url", content: `${url}/` });
  if (imagen) meta.push({ property: "og:image", content: imagen }, { property: "og:image:alt", content: `${publico.nombre}, ${(publico.subtitulo || "").toLowerCase()}` });
  meta.push(
    { name: "twitter:card", content: imagen ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: titulo },
    { name: "twitter:description", content: descripcion(publico) },
  );
  if (imagen) meta.push({ name: "twitter:image", content: imagen });
  return meta;
}

/** Objeto JSON-LD de schema.org LocalBusiness. */
function localBusiness(publico, profesionales) {
  const url = quitarBarra(publico.url);
  const precios = publico.servicios.map((s) => s.precio).filter((p) => p > 0);
  const datos = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: publico.nombre,
    description: descripcion(publico),
    telephone: publico.telefono.replace(/\s/g, ""),
  };
  if (url) datos.url = `${url}/`;
  if (url) datos["@id"] = `${url}/#negocio`;
  const imagen = urlImagen(publico);
  if (imagen) datos.image = imagen;
  if (publico.emailContacto) datos.email = publico.emailContacto;
  const d = publico.direccion;
  if (d) {
    datos.address = { "@type": "PostalAddress", streetAddress: d.calle, postalCode: d.codigoPostal, addressLocality: d.ciudad, addressCountry: d.pais };
  }
  const horario = horarioSchema(profesionales);
  if (horario.length) datos.openingHoursSpecification = horario;
  if (precios.length) datos.priceRange = `${Math.min(...precios)} € - ${Math.max(...precios)} €`;
  return datos;
}

/** El JSON-LD listo para meter en <script type="application/ld+json"> sin romper el HTML. */
const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

module.exports = { metaCompartir, localBusiness, jsonLd };
