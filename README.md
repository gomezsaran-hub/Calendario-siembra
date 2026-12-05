# Siembra Lunar

PWA comunitaria para descubrir qué sembrar según estaciones, ubicación y fases lunares.

## Fase 1 incluida

- Next.js 15 App Router y TypeScript.
- Tailwind CSS y shadcn/ui.
- Español e inglés con `next-intl`.
- Tema claro y oscuro con `next-themes`.
- Layout responsive con navegación móvil y escritorio.
- Manifest PWA y service worker con Serwist.
- Workflow básico de GitHub Actions.

## Desarrollo local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000/es`.

## Variables de entorno

Consulta `.env.example`. Las variables de Supabase se conectarán desde la Fase 2.

## Calidad

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## PWA

Ejecuta el build de producción y prueba la instalación desde un navegador compatible:

```bash
npm run build
npm start
```
