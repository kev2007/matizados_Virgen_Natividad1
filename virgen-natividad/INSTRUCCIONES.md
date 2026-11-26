# Matizados Generales Virgen Natividad · Sistema v2

## Cómo ejecutarlo
1. Extrae el ZIP y abre `index.html` con doble clic (Chrome, Edge o Firefox).
2. La primera vez necesita internet para cargar las fuentes y las librerías de PDF (jsPDF) y Excel (SheetJS).
3. Elige **Soy cliente** o **Administrador / personal**.

## Usuarios de demostración
| Usuario | Contraseña | Acceso |
|---|---|---|
| Wenceslao | 10020147 | Propietario (todos los módulos) |
| apoyo | apoyo123 | Ventas, Matizados, Clientes |
| matizador | matiz123 | Matizados |

Las contraseñas se guardan con hash SHA-256 y sal. Cámbialas desde *Usuarios y permisos*.

## Estructura
- `index.html` · pantalla de entrada, portal cliente y panel administrador
- `css/` · `styles.css` (base), `extras.css` (portal), `sistema.css` (administrador)
- `js/nucleo.js` · base de datos, reglas de negocio, transacciones, seguridad, auditoría
- `js/modulos.js` · interfaz de los 10 módulos · `js/documentos.js` · PDF y Excel
- `js/portal.js` · portal del cliente (pedidos y solicitudes, no ventas)
- `js/chatbot.js`, `js/ui.js`, `js/cliente.js`, `js/main.js`, `js/datos.js`, `js/api.js`, `js/utils.js`, `js/imagenes.js`

## Dónde se guardan los datos
En este paquete la base es **persistente en el navegador (localStorage)** del equipo donde se usa.
Haz copias desde *Auditoría y respaldo → Respaldo (JSON)* y restáuralas en otro equipo.
La conexión centralizada a Google Sheets con servidor seguro (login con hash en el servidor,
`LockService`, migración de tus pestañas) es la siguiente fase; toda la lógica pasa por `OP.*`
en `nucleo.js`, por lo que el cambio queda localizado en ese archivo.

## Diseño y paleta (v2.1)
Tonys Pink `#E2928D` · Mandys Pink `#F4CAAB` · Rob Roy `#E6C570` · Cutty Sark `#4F766F` · Nevada `#6D7172`.
Los colores están como variables al inicio de `css/styles.css` (`:root`), cámbialos ahí.

## Imágenes
Ver `img/LEEME.txt`. Orden: tu foto en `img/` → foto libre de Wikimedia Commons → ilustración SVG.

## Correcciones de esta versión
- El login ya se oculta al ingresar y el panel ya no se ve antes de iniciar sesión (`[hidden]` era anulado por el CSS).
- Categorías "Matizado" y "Matizados" unificadas (también en bases ya guardadas).
- Colores de la biblioteca como botones accesibles con teclado; etiquetas ARIA; favicon; tecla Esc cierra carrito y chat.
- Diseño responsive sin desplazamiento horizontal en móvil; botón Carrito oculto en el panel administrador.
- PDF y gráficos con la nueva paleta.


## Conexión MySQL local (integración añadida)
1. Inicia MySQL desde XAMPP.
2. Ejecuta `backend/schema.sql` desde phpMyAdmin (pestaña SQL).
3. Copia `backend/.env.example` como `backend/.env` y configura tu contraseña MySQL.
4. Abre una terminal en `backend` y ejecuta `npm install` y luego `npm start`.
5. Entra a `http://localhost:3000`. No abras `index.html` directamente.
6. Comprueba `http://localhost:3000/api/estado/conexion`.

La conexión sincroniza el estado completo de esta versión con una fila JSON en MySQL
para conservar los módulos existentes. La copia local del navegador se mantiene como
respaldo; para trabajo multiusuario o producción se recomienda una siguiente fase con
tablas relacionales y autenticación/autorización en el servidor.
