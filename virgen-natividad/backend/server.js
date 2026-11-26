require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 3000);
app.use(express.json({ limit: '10mb' }));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'virgen_natividad',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});

// Devuelve el estado completo del sistema almacenado en MySQL.
app.get('/api/estado', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT estado FROM sistema_estado WHERE id = 1');
    if (!rows.length) return res.json({ state: null });
    const value = rows[0].estado;
    return res.json({ state: typeof value === 'string' ? JSON.parse(value) : value });
  } catch (error) {
    console.error('GET /api/estado:', error.message);
    return res.status(500).json({ error: 'No se pudo leer la base de datos MySQL' });
  }
});

// Guarda el estado completo. Las consultas usan parámetros para evitar inyección SQL.
app.put('/api/estado', async (req, res) => {
  try {
    const state = req.body && req.body.state;
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      return res.status(400).json({ error: 'El estado enviado no es válido' });
    }
    const json = JSON.stringify(state);
    await pool.execute(
      `INSERT INTO sistema_estado (id, estado, actualizado_en)
       VALUES (1, ?, CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE estado = VALUES(estado), actualizado_en = CURRENT_TIMESTAMP`,
      [json]
    );
    return res.json({ ok: true, mensaje: 'Datos guardados en MySQL' });
  } catch (error) {
    console.error('PUT /api/estado:', error.message);
    return res.status(500).json({ error: 'No se pudo guardar en MySQL' });
  }
});

app.get('/api/estado/conexion', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, mensaje: 'Conectado correctamente a MySQL' });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: 'Error de conexión con MySQL' });
  }
});

// Evita publicar archivos internos del backend; solo se sirve el frontend.
app.use('/backend', (req, res) => res.sendStatus(404));
app.use(express.static(path.join(__dirname, '..')));

app.listen(PORT, () => {
  console.log(`Sistema Virgen Natividad: http://localhost:${PORT}`);
});
