# Carmo Dental Web V2.2.0
Vista previa estática independiente, sin dependencias ni conexión al ERP. No es un sistema de reservas real. Todo el contenido clínico/comercial debe ser validado antes de publicar. Se reutiliza el logo del proyecto administrativo; ilustración vectorial original. No se inventan profesionales, dirección ni teléfonos.

## Vercel
Crea un repositorio NUEVO `carmo-dental-web`, sube el contenido de esta carpeta (no el ZIP). Importa ese repositorio como NUEVO proyecto en Vercel, preset Other, sin comando de build, directorio de salida `public`. No agregues variables de entorno ni credenciales. No modifiques el proyecto Dentalweb.

## Local
Desde la raíz: `python -m http.server 8000 --directory public` y abre http://localhost:8000. Alternativamente usa cualquier servidor estático. No requiere npm.

## Antes de publicar
Confirmar servicios, perfiles, fotos, contactos, horarios, aviso de privacidad y dominio. Quitar noindex del HTML únicamente cuando se apruebe el contenido. La futura V2.2.1 requiere API restringida, validación transaccional de disponibilidad, protección antiabuso y consentimiento; no conectar directamente la base de datos desde el navegador. El formulario actual no recoge datos personales ni hace solicitudes. No hay integración WhatsApp, correo, seguimiento ni estadísticas reales. No se instaló Next.js debido a falta de acceso al registro npm; la implementación estática es deliberadamente portable y puede migrarse posteriormente.
