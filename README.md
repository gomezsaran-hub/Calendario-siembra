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

## Fase 3: inicio, luna, clima y ubicación

- La pantalla pública `/es` y `/en` reúne la fase lunar actual y las próximas lunas llena y nueva, clima, recomendaciones estacionales, consejo y refrán del día, experiencias aprobadas, datos agregados y plantas destacadas.
- Las recomendaciones usan `plants` y `plant_regions`, la estación del hemisferio, la fase lunar sugerida y condiciones meteorológicas. Las indicaciones lunares son una tradición agrícola, no una garantía.
- El clima se obtiene de Open-Meteo sin clave propia. La ruta `/api/weather?lat=41.4&lon=-3.7` valida coordenadas, consulta las condiciones actuales y el pronóstico de siete días; las solicitudes habituales se almacenan en caché durante 10 minutos. `/es/clima` muestra el detalle.
- La ubicación es opcional. Sin sesión se guarda localmente; con sesión se guarda en el perfil con coordenadas redondeadas a dos decimales. No se publica y se puede quitar desde la pantalla. La búsqueda de ciudades usa `/api/geocoding` y Open-Meteo.
- Para desplegar los nuevos campos y funciones públicas seguras, vincula primero el proyecto con `npx supabase link --project-ref <project-ref>` y ejecuta:

  ```bash
  npx supabase db push --remote
  ```

- La migración `supabase/migrations/20261205023200_phase3_location_and_public_metrics.sql` agrega los datos de ubicación y RPCs que devuelven únicamente contadores y vistas previas limitadas a experiencias aprobadas. El service worker usa NetworkFirst para HTML, NetworkOnly para las demás APIs/RSC y caché de 10 minutos únicamente para el clima.

## Fase 4: catálogo y calendarios

- `/es/plantas` y `/en/plantas` muestran el catálogo aprobado con búsqueda sin tildes, filtros combinables, orden por temporada o popularidad y carga progresiva. Cada ficha `/{locale}/plantas/{slug}` incluye datos de cultivo, ventanas mensuales, compañeras, plagas, consejos, experiencias aprobadas y metadatos Open Graph.
- Las personas con sesión pueden proponer una planta nueva o una edición desde `/{locale}/plantas/proponer`. Las propuestas permanecen pendientes y se revisan en `/{locale}/moderacion`; la migración agrega RLS y una función de revisión restringida a moderadores.
- El calendario general muestra fases lunares y cultivos en temporada. El calendario personal permite crear, editar, borrar y completar labores, asociarlas a plantas, repetirlas cada N días y exportarlas como `.ics`. Los recordatorios usan la Notification API local y solo se ejecutan mientras el calendario está abierto; Web Push no está configurado.
- La lógica de temporada y fase lunar está en `src/lib/sowing.ts` y `src/lib/moon-rules.ts`, con pruebas Vitest. Las recomendaciones lunares son una tradición agrícola, no una garantía.
- Aplica la migración nueva en el proyecto vinculado:

  ```bash
  npx supabase db push --remote
  ```

- Después de ejecutar `supabase/seed.sql`, ejecuta también `supabase/seed_phase4.sql` desde **SQL Editor** para agregar 40 cultivos internacionales y sus regiones/relaciones de forma idempotente. El catálogo queda con al menos 90 plantas si ya se cargó el seed base.
- Para comprobarlo manualmente, visita `/es/plantas` y `/en/plantas`, busca con y sin tildes, combina filtros, abre una ficha y envía una propuesta. Con una cuenta, crea/edita/completa eventos, activa recordatorios, exporta el `.ics` y verifica que una cuenta común no pueda revisar propuestas ajenas ni abrir `/{locale}/moderacion`.

## Fase 5: comunidad

- `/es/comunidad` y `/en/comunidad` muestran experiencias aprobadas con búsqueda sin tildes, filtros combinables, orden, paginación progresiva y una vista reducida para visitantes. Las fichas públicas `/comunidad/{id}` permiten compartir, reaccionar, guardar favoritos y comentar; los autores pueden editar o borrar sus experiencias.
- `/comunidad/nueva` requiere sesión. La fase lunar se calcula desde la fecha de siembra, se admiten hasta seis imágenes con texto alternativo y atribución, y el umbral configurable de experiencias aprobadas determina si una publicación nueva queda pendiente. Editar el texto o las imágenes de una experiencia aprobada la devuelve a revisión.
- Los comentarios admiten respuestas de un nivel y tienen límite de frecuencia. Perfiles públicos `/comunidad/usuarios/{username}` muestran únicamente el nombre, avatar, país aproximado, biografía, nivel, insignias y experiencias aprobadas. El perfil propio reúne experiencias, favoritos y comentarios.
- Las notificaciones privadas se cargan al abrir el menú y actualizan el contador cada minuto; no se usa Supabase Realtime ni Web Push. Las normas están en `/normas`. La moderación de reportes y contenido queda en `/moderacion`, y las mutaciones siguen usando las políticas RLS/auditoría.
- Para aplicar los cambios de esquema, ejecuta la migración nueva `supabase/migrations/20261205211100_phase5_community.sql` con:

  ```bash
  npx supabase db push --remote
  ```

- No hay seed nuevo para esta fase; no vuelvas a ejecutar ningún seed por Fase 5. Para una revisión manual de RLS, reemplaza los UUID indicados y ejecuta `supabase/tests/rls_phase5.sql` en SQL Editor. Los RPC de feed, comentarios, contadores y estadísticas lunares usan `SECURITY DEFINER` con `search_path` fijo y solo exponen datos públicos o agregados.
- Para probar: visita `/es/comunidad` y `/en/comunidad` como visitante y con sesión; crea una experiencia con imágenes, reacciona, comenta/responde, guarda favoritos, comparte y edita/elimina una publicación propia. Comprueba el perfil público, las pestañas de perfil, el contador de notificaciones y el flujo de reportes con una cuenta moderadora. Las cuentas nuevas deben quedar en revisión según el umbral.

## PWA

El service worker se desactiva en desarrollo. Para probar instalación y comportamiento de producción:

```bash
npm run build
npm start
```
