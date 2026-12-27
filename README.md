# Carmo Dental Web V2.2.7

Rediseño del sitio público, basado en CarmoDentalPlace-main. Inter (Google Fonts, con alternativa local del sistema), colores corporativos, portada con guía de reserva y fotografía de la galería CMS cuando existe. No se incluyen fotografías ficticias de la clínica.

## Actualización
Copiar los archivos de este paquete al repositorio CarmoDentalPlace, sin borrar `.git`, `.env.local` ni las variables de Vercel. Revisar `git diff` antes de confirmar. No requiere SQL ni cambios en Dentalweb.

Vista local: `py -m http.server 5500 --directory public` (solo diseño; API no disponible). Para funciones de servidor, usar Vercel dev con las variables del proyecto público. Mantener el proyecto Vercel existente y su configuración.

Google Fonts requiere acceso a fonts.googleapis.com y fonts.gstatic.com; la CSP permite exclusivamente esos orígenes adicionales. Si no carga, se utiliza system-ui. La indexación continúa desactivada. Las API, el formulario de reservas y el cron conservan su código original.

Pruebas: `node --test tests/*.cjs`. La revisión de navegador local quedó bloqueada por la política del entorno; verificar escritorio, móvil, CMS y reservas en un despliegue Preview antes de publicar.
