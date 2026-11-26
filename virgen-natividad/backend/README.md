# Conexión MySQL local

1. Inicia MySQL desde XAMPP.
2. En phpMyAdmin abre la pestaña SQL y ejecuta `schema.sql`.
3. En esta carpeta copia `.env.example` como `.env` y revisa usuario/contraseña.
4. Abre la terminal en esta carpeta y ejecuta `npm install`.
5. Ejecuta `npm start`.
6. Abre `http://localhost:3000` (no abras `index.html` con doble clic).
7. Prueba `http://localhost:3000/api/estado/conexion`.

Esta integración conserva el modelo de datos interno de la aplicación y guarda una
instantánea JSON completa en una fila de MySQL. Es una adaptación para conectar esta
versión con cambios mínimos; no equivale todavía a normalizar cada módulo en tablas
relacionales independientes. Para uso en producción se debe implementar autenticación
y autorización en el servidor, además de dividir los datos en tablas relacionadas.
