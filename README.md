# Siembra Lunar

PWA comunitaria para descubrir qué sembrar según estaciones, ubicación y fases lunares.

## Fase 1

- Next.js 15 App Router, TypeScript y Tailwind CSS 4.
- Español e inglés con `next-intl`, tema claro/oscuro y navegación responsive.
- PWA con Serwist y workflow básico de GitHub Actions.

## Requisitos

- Node.js 20 o posterior y npm.
- Proyecto de Supabase para usar autenticación, base de datos e imágenes.
- Docker Desktop si se desea ejecutar Supabase localmente.

## Configuración local

```bash
npm install
cp .env.example .env.local
```

Completa `.env.local` con las credenciales de **Project Settings → API**:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<secret-service-role-key>
```

La clave `SUPABASE_SERVICE_ROLE_KEY` solo se utiliza en el servidor; nunca debe llevar el prefijo `NEXT_PUBLIC_` ni importarse desde un componente cliente. Configura las mismas variables en Vercel como variables de entorno protegidas para Production, Preview y Development.

### Base de datos

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard) y configura las variables anteriores.
2. Instala/usa la CLI y vincula el proyecto:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   ```

3. Aplica las migraciones:

   ```bash
   npx supabase db push
   ```

4. Carga el catálogo inicial desde **SQL Editor** ejecutando `supabase/seed.sql`. Para una base local, `npx supabase start` seguido de `npx supabase db reset` aplica migraciones y seed de acuerdo con `supabase/config.toml`.
5. Si haces cambios de esquema, genera de nuevo los tipos:

   ```bash
   npx supabase gen types typescript --project-id <project-ref> --schema public > src/types/database.ts
   ```

   Para el Supabase local puede usarse `npx supabase gen types typescript --local --schema public > src/types/database.ts`. Revisa después las utilidades de tipo locales `Tables`, `Enums` y `Views`, y actualízalas si cambia el formato generado.
6. Configura el proveedor de Google en **Authentication → Providers → Google**. En Google Cloud crea credenciales OAuth y agrega como URI de redirección autorizada `https://<project-ref>.supabase.co/auth/v1/callback`. En **Authentication → URL Configuration** establece `http://localhost:3000` como URL local y añade la URL de producción y las URLs Preview de Vercel a la lista permitida.
7. Para habilitar al primer administrador, crea primero esa cuenta y ejecuta una sola vez en **SQL Editor** el contenido de `supabase/make_admin.sql`, reemplazando `TU_CORREO` por su correo real.

El proyecto usa las imágenes con `unoptimized` en Next.js, por lo que las imágenes externas validadas no requieren patrones remotos globales en `next.config.ts`. La API de validación solo admite HTTPS, bloquea direcciones locales/reservadas y limita tipo, tamaño, redirecciones y tiempo. Elegir “solo enlazar” conserva el enlace externo y puede dejar de funcionar si el origen lo elimina.

## Desarrollo y comprobaciones

```bash
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

Abre `http://localhost:3000/es`. Las rutas de comunidad, perfil, calendario personal y administración requieren sesión; `/admin` también verifica el rol de administrador en servidor y en RLS. El archivo `supabase/tests/rls.sql` contiene una prueba manual: sustituye los UUID de ejemplo por dos usuarios y una experiencia de prueba antes de ejecutarla.

## Imágenes y Storage

Los buckets `avatars`, `experience-photos` y `plant-images` son públicos para lectura y limitan escrituras a la carpeta del usuario autenticado. `ImagePicker` comprime imágenes en el navegador y permite subir una imagen, enlazar una URL HTTPS o seleccionar un avatar original de `public/avatars`. Antes de elegir una imagen se solicita confirmar el derecho de uso; el crédito es opcional. En la comunidad se pueden reportar imágenes; los moderadores pueden ocultarlas y resolver el reporte desde `/moderacion`.

## PWA

El service worker se desactiva en desarrollo. Para probar instalación y comportamiento de producción:

```bash
npm run build
npm start
```
