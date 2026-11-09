const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// Puerto dinámico (Render asigna uno automáticamente o usa 3000 en local)
const PORT = process.env.PORT || 3000;

// Configuración de conexión optimizada para TiDB Cloud y local
const db = mysql.createConnection({
    host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
    user: process.env.MYSQLUSER || process.env.DB_USER || 'root',
    password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || 'HerrajesAlu#9799',
    database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'herrajes_db',
    port: process.env.MYSQLPORT || process.env.DB_PORT || 4000, // TiDB Cloud usa el puerto 4000
    ssl: {
        rejectUnauthorized: true // ¡Obligatorio para TiDB Cloud!
    }
});

db.connect((err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err);
        return;
    }
    console.log('¡Conectado exitosamente a la base de datos de Herrajes González en la nube!');
});

// GET: Obtener productos calculando precio_venta dinámicamente
app.get('/api/productos', (req, res) => {
    const query = `
        SELECT *, 
        ROUND(precio_costo + (precio_costo * margen_ganancia_porcentaje / 100), 2) AS precio_venta 
        FROM productos 
        ORDER BY categoria, nombre_producto
    `;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// POST: Registrar un nuevo producto
app.post('/api/productos', (req, res) => {
    const { codigo_producto, nombre_producto, categoria, precio_costo, margen_ganancia_porcentaje, stock_actual, stock_minimo } = req.body;
    const query = `
        INSERT INTO productos (codigo_producto, nombre_producto, categoria, precio_costo, margen_ganancia_porcentaje, stock_actual, stock_minimo) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    db.query(query, [codigo_producto, nombre_producto, categoria, precio_costo, margen_ganancia_porcentaje, stock_actual, stock_minimo], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Producto registrado exitosamente' });
    });
});

// PUT: Actualizar un producto existente
app.put('/api/productos/:id', (req, res) => {
    const { id } = req.params;
    const { codigo_producto, nombre_producto, categoria, precio_costo, margen_ganancia_porcentaje, stock_actual, stock_minimo } = req.body;
    const query = `
        UPDATE productos 
        SET codigo_producto = ?, nombre_producto = ?, categoria = ?, precio_costo = ?, margen_ganancia_porcentaje = ?, stock_actual = ?, stock_minimo = ? 
        WHERE id = ?
    `;
    db.query(query, [codigo_producto, nombre_producto, categoria, precio_costo, margen_ganancia_porcentaje, stock_actual, stock_minimo, id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Producto actualizado correctamente' });
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});