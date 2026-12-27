# Carmo Dental Web V2.2.8

Rediseño del sitio público, basado en CarmoDentalPlace-main. Inter (Google Fonts, con alternativa local del sistema), colores corporativos, portada con guía de reserva y fotografía de la galería CMS cuando existe. No se incluyen fotografías ficticias de la clínica.

## Actualización
Copiar los archivos de este paquete al repositorio CarmoDentalPlace, sin borrar `.git`, `.env.local` ni las variables de Vercel. Revisar `git diff` antes de confirmar. No requiere SQL ni cambios en Dentalweb.

Vista local: `py -m http.server 5500 --directory public` (solo diseño; API no disponible). Para funciones de servidor, usar Vercel dev con las variables del proyecto público. Mantener el proyecto Vercel existente y su configuración.

Google Fonts requiere acceso a fonts.googleapis.com y fonts.gstatic.com; la CSP permite exclusivamente esos orígenes adicionales. Si no carga, se utiliza system-ui. La indexación continúa desactivada. Las API, el formulario de reservas y el cron conservan su código original.

Pruebas: `node --test tests/*.cjs`. La revisión de navegador local quedó bloqueada por la política del entorno; verificar escritorio, móvil, CMS y reservas en un despliegue Preview antes de publicar.

## Seguridad V2.2.8
- Copiar `.env.example` a `.env.local` en la raíz; completar claves solo localmente o en Vercel. No colocar secretos en `public/` ni en `.env.example`.
- `.gitignore` excluye variables y archivos de claves; `.vercelignore` añade protección para despliegues por CLI. No sustituyen una revisión de archivos ya versionados.
- Antes de subir: `git check-ignore -v .env.local` y `git ls-files -- ".env*" "**/.env*"`. Solo deben aparecer plantillas sin secretos.
- Si `.env` o `.env.local` ya está registrado, ejecutar `git rm --cached --ignore-unmatch .env .env.local` (conserva los archivos locales). Revisar otros archivos sensibles y retirarlos individualmente. Rotar cualquier clave que haya sido publicada, incluso si se elimina el archivo del último commit. El historial puede conservarla.
- Configurar las seis variables del ejemplo en Vercel; las claves reales nunca van en GitHub. El secreto WEB_BOOKING_SECRET debe coincidir con Dentalweb.
- No cambiar SQL ni el repositorio administrativo. La integración real requiere configuración y pruebas previas.

## V2.2.9 — Reservas inteligentes
Proyecto público completo basado en 2.2.8. Conserva el diseño Inter, CMS y protección .env/.vercelignore. El nuevo flujo consulta al administrativo para habilitar la reserva y obtener el rango de fechas en la zona de la clínica. Ofrece tarjetas de horarios, campos de contacto, CAPTCHA, mensajes de estado y seguimiento. Una solicitud requiere confirmación humana; no se crea automáticamente una cita clínica.
Primero aplica el nuevo SQL y parche administrativo 2.2.9 en pruebas. Luego actualiza este repositorio y despliega en el mismo Vercel público. No se necesitan variables nuevas. El .env.example ya incluye los dominios; rellena claves solo en .env.local privado y Vercel, nunca dentro de public/. El sitio público no necesita credenciales directas de Supabase.
Cloudflare: crea un widget Turnstile Free, región Rest of World, hostname carmo-dentalpl.vercel.app, modo Managed. Site Key → TURNSTILE_SITE_KEY y Secret Key → TURNSTILE_SECRET del Vercel público. WEB_BOOKING_SECRET idéntico en ambos proyectos. CRON_SECRET solo en el proyecto público. Resend (opcional para notificaciones por correo): dominio/remitente verificado, RESEND_API_KEY y BOOKING_EMAIL_FROM solo en administrativo. Mantener tu selección de zona clínica; no asumir zona por ubicación del administrador.
El archivo LICENSE Apache 2.0 que traía el repositorio público se conserva. No se agrega licencia nueva ni se cambian derechos del código administrativo.
Usa npm/pnpm solo según proyecto administrativo; el web conserva Vercel Other, output public. Pruebas públicas: node --test tests/*.cjs. Para comprobar integración, configurar ambos proyectos y reservar con datos ficticios, verificar entrada en bandeja y confirmar desde recepción. El seguimiento mediante código sigue disponible aunque falte CAPTCHA, si el puente funciona. Noindex se mantiene hasta lanzamiento aprobado.
