FROM node:20-alpine AS builder

WORKDIR /app

# Copiar todo el código (incluyendo shared y otros workspaces si hiciera falta)
COPY . .

# Instalar dependencias de paquetes compartidos
WORKDIR /app/canvas-comparator
RUN npm ci

WORKDIR /app/proptech-suite
RUN npm ci
RUN npm run build

# Servir con nginx
FROM nginx:alpine
COPY --from=builder /app/proptech-suite/dist /usr/share/nginx/html
COPY proptech-suite/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
