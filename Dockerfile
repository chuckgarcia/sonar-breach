# Servidor de salas. Solo lleva el servidor y las reglas del juego.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY servidor/package.json servidor/package-lock.json servidor/
RUN cd servidor && npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY js/reglas.js js/
COPY servidor/index.js servidor/sala.js servidor/almacen.js servidor/
USER node
CMD ["node","servidor/index.js"]
