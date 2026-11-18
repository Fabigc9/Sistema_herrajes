require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const session = require('express-session');
const path = require('path');

const app = express();

app.use(session({
    secret: process.env.SESSION_SECRET || 'clave_secreta_herrajes_local',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 8 * 60 * 60 * 1000,
        secure: false,
        sameSite: 'lax'
    }
}));

app.use(express.json());
app.use(cors({ origin: true, credentials: true }));
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

const PORT = process.env.PORT || 3000;

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'herrajes_db',
    port: process.env.DB_PORT || 3306
};

const db = mysql.createConnection(dbConfig);

db.connect((err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err);
        return;
    }
    console.log(`¡Conectado exitosamente a la base de datos en ${dbConfig.host}!`);
});

function requireAuth(req, res, next) {
    if (req.session && req.session.isLoggedIn) {
        return next();
    }
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ error: 'Acceso no autorizado.' });
    }
    res.redirect('/login');
}

app.get('/login', (req, res) => {
    if (req.session && req.session.isLoggedIn) return res.redirect('/');
    res.sendFile(path.resolve(__dirname, 'public', 'login.html'));
});

app.get('/', requireAuth, (req, res) => {
    res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
});

app.get('/index.html', requireAuth, (req, res) => {
    res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
});

app.post('/api/login', (req, res) => {
    const username = (req.body.username || '').trim();
    const password = (req.body.password || '').trim();
    
    if (username === 'admin_herrajes' && password === 'HerrajesAlu#9799') {
        req.session.isLoggedIn = true;
        req.session.username = username;
        return res.json({ success: true, message: 'Inicio de sesión exitoso' });
    } else {
        return res.status(401).json({ success: false, error: 'Usuario o contraseña incorrectos' });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ success: true });
    });
});

app.get('/api/check-session', (req, res) => {
    if (req.session && req.session.isLoggedIn) {
        return res.json({ isLoggedIn: true, username: req.session.username });
    }
    res.json({ isLoggedIn: false });
});

// GET: Obtener productos con cálculos financieros e inclusión de ambos códigos
app.get('/api/productos', requireAuth, (req, res) => {
    const query = `
        SELECT *, 
        ROUND(precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100), 2) AS costo_sin_iva,
        ROUND((precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100)) * 1.16, 2) AS costo_con_iva_16,
        ROUND(precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100), 2) AS costo_descuento_proveedor,
        ROUND(((precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100)) * 1.16) * (1 + COALESCE(margen_ganancia_porcentaje, 10.00) / 100), 2) AS venta_por_pieza,
        ROUND((((precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100)) * 1.16) * (1 + COALESCE(margen_ganancia_porcentaje, 10.00) / 100)) * COALESCE(factor_corte, 1.15), 2) AS venta_por_corte,
        ROUND((((precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100)) * 1.16) * (1 + COALESCE(margen_ganancia_porcentaje, 10.00) / 100)) - (precio_costo * (1 - COALESCE(descuento_proveedor_porcentaje, 6.00) / 100)), 2) AS ganancia
        FROM productos 
        ORDER BY categoria, nombre_producto
    `;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/productos', requireAuth, (req, res) => {
    const { codigo_negocio, codigo_proveedor, nombre_producto, categoria, precio_costo, descuento_proveedor_porcentaje, margen_ganancia_porcentaje, factor_corte, stock_actual, stock_minimo } = req.body;
    const query = `
        INSERT INTO productos (codigo_negocio, codigo_proveedor, nombre_producto, categoria, precio_costo, descuento_proveedor_porcentaje, margen_ganancia_porcentaje, factor_corte, stock_actual, stock_minimo) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.query(query, [
        codigo_negocio, codigo_proveedor, nombre_producto, categoria, precio_costo, 
        descuento_proveedor_porcentaje, margen_ganancia_porcentaje, factor_corte, 
        stock_actual, stock_minimo
    ], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Producto creado correctamente' });
    });
});

app.put('/api/productos/:id', requireAuth, (req, res) => {
    const { id } = req.params;
    const { codigo_negocio, codigo_proveedor, nombre_producto, categoria, precio_costo, descuento_proveedor_porcentaje, margen_ganancia_porcentaje, factor_corte, stock_actual, stock_minimo } = req.body;
    const query = `
        UPDATE productos 
        SET codigo_negocio = ?, codigo_proveedor = ?, nombre_producto = ?, categoria = ?, precio_costo = ?, descuento_proveedor_porcentaje = ?, margen_ganancia_porcentaje = ?, factor_corte = ?, stock_actual = ?, stock_minimo = ? 
        WHERE id = ?
    `;
    db.query(query, [
        codigo_negocio, codigo_proveedor, nombre_producto, categoria, precio_costo, 
        descuento_proveedor_porcentaje, margen_ganancia_porcentaje, factor_corte, 
        stock_actual, stock_minimo, id
    ], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Producto actualizado correctamente' });
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});