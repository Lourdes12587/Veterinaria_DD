# Imagen de la agenda. Las claves no van dentro: llegan con env_file y un volumen.
FROM node:24-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

# Primero las dependencias: si no cambian, Docker reutiliza esta capa.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Usuario sin privilegios que ya trae la imagen (uid 1000).
USER node
EXPOSE 4000
CMD ["node", "index.js"]
