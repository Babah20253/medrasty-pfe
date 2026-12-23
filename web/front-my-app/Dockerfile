# Dashboard Medrasty (React) : build statique servi par Nginx sur le port 80
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Adresses vues par le NAVIGATEUR : elles sont figées dans le build
ARG REACT_APP_API_URL=http://localhost:8000
ARG REACT_APP_LANDING_URL=http://localhost:3000
ENV REACT_APP_API_URL=$REACT_APP_API_URL \
    REACT_APP_LANDING_URL=$REACT_APP_LANDING_URL \
    CI=false
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
