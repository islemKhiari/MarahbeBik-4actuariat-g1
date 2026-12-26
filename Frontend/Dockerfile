# ===== Stage 1 : build Angular =====
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ===== Stage 2 : servir les fichiers statiques avec nginx =====
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/marhabebik/browser /usr/share/nginx/html
EXPOSE 80
