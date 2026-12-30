# Construit le frontend (Vite) puis le sert avec Nginx. Contexte de build = racine du dépôt.
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
# API sur le MÊME domaine (/api) : pas de CORS, pas d'URL à reconfigurer.
ENV VITE_API_URL=/api
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
