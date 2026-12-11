# Despliegue de ObraAR con HTTPS

La aplicación es un sitio estático: `npm run build` genera `dist/`. Solo hace falta servirlo con un certificado HTTPS válido (requisito de WebXR).

## A) Hosting gratuito (más fácil)
**Netlify**: "Add new site" > "Import from Git" > elegir este repositorio. Ya trae `netlify.toml` (build `npm run build`, carpeta `dist`).
**Vercel**: "Add New Project" > importar el repositorio. Ya trae `vercel.json`.
Ambos entregan un enlace `https://...` con certificado confiable.

## B) Docker en un servidor propio
Requisitos: servidor con Docker, dominio apuntando a su IP, puertos 80 y 443 abiertos.

    DOMAIN=obraar.midominio.com docker compose up -d --build

Caddy obtiene y renueva el certificado Let's Encrypt automáticamente.
Prueba local (sin dominio): `docker compose up --build` y abrir https://localhost (el navegador pedirá confiar en el certificado local).

## C) Prueba rápida con el visor
`npm run dev` y, en otra terminal, `cloudflared tunnel --url http://localhost:5173` (o `ngrok http 5173`) para obtener un enlace HTTPS temporal.

## Notas
- Los proyectos se guardan en el navegador de cada usuario (localStorage); no hay servidor ni base de datos.
- La entrada WebXR no ha sido validada con un visor físico.
