require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const session = require('express-session');
const path = require('path');

const app = express();

// Indicar a Express que confíe en el proxy inverso de Render (Necesario para HTTPS y sesiones)
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Configuración de sesiones adaptada para Local y Render (HTTPS)
app.use(session({
    secret: process.env.SESSION_SECRET || 'clave_secreta_temporal_herrajes',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 8 * 60 * 60 * 1000, // Duración de la sesión: 8 horas
        secure: process.env.NODE_ENV === 'production', // Requerido en HTTPS (Render)
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
    }
}));

app.use(express.json());

// Configuración de CORS adaptada para permitir envío de cookies/sesiones
app.use(cors({
    origin: true,
    credentials: true
}));

// Servir archivos estáticos secundarios (CSS, JS, imágenes), sin servir index.html por defecto
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// Puerto dinámico (Render asigna uno automáticamente o usa 3000 en local)
const PORT = process.env.PORT || 3000;

// Configuración de conexión optimizada para TiDB Cloud usando las variables del panel de Render y local
const db = mysql.createConnection({
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || 'HerrajesAlu#9799',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'herrajes_db',
    port: process.env.DB_PORT || process.env.MYSQLPORT || 4000,
    ssl: {
        rejectUnauthorized: true // Obligatorio para TiDB Cloud
    }
});

db.connect((err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err);
        return;
    }
    console.log('¡Conectado exitosamente a la base de datos de Herrajes González en la nube!');
});

// ==========================================
// CONTROL DE ACCESO A PÁGINAS (VISTAS)
// ==========================================

// Middleware para verificar autenticación
function requireAuth(req, res, next) {
    if (req.session && req.session.isLoggedIn) {
        return next();
    }
    // Si la petición viene de la API, devuelve error JSON 401
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(401).json({ error: 'Acceso no autorizado. Inicia sesión para continuar.' });
    }
    // Si intenta acceder a una vista de navegador, redirige a la pantalla de login
    res.redirect('/login');
}

// Ruta para la pantalla de inicio de sesión
app.get('/login', (req, res) => {
    if (req.session && req.session.isLoggedIn) {
        return res.redirect('/');
    }
    res.sendFile(path.resolve(__dirname, 'public', 'login.html'));
});

// Ruta principal protegida (Panel de control / Inventario)
app.get('/', requireAuth, (req, res) => {
    res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
});

// Redirección o protección si intentan escribir /index.html directamente
app.get('/index.html', requireAuth, (req, res) => {
    res.sendFile(path.resolve(__dirname, 'public', 'index.html'));
});

// ==========================================
// SISTEMA DE AUTENTICACIÓN (LOGIN / LOGOUT)
// ==========================================

// Endpoint POST para iniciar sesión
app.post('/api/login', (req, res) => {
    const username = (req.body.username || '').trim();
    const password = (req.body.password || '').trim();
    
    // Credenciales directas de prueba e ingreso seguro
    const adminUser = 'admin_herrajes';
    const adminPass = 'HerrajesAlu#9799';

    if (username === adminUser && password === adminPass) {
        req.session.isLoggedIn = true;
        req.session.username = username;
        return res.json({ success: true, message: 'Inicio de sesión exitoso' });
    } else {
        console.log(`Intento de login fallido con usuario: "${username}"`);
        return res.status(401).json({ success: false, error: 'Usuario o contraseña incorrectos' });
    }
});

// Endpoint POST para cerrar sesión
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'No se pudo cerrar la sesión' });
        }
        res.clearCookie('connect.sid'); // Limpia la cookie de sesión
        res.json({ success: true, message: 'Sesión cerrada correctamente' });
    });
});

// Endpoint para verificar si el usuario actual ya está autenticado
app.get('/api/check-session', (req, res) => {
    if (req.session && req.session.isLoggedIn) {
        return res.json({ isLoggedIn: true, username: req.session.username });
    }
    res.json({ isLoggedIn: false });
});

// ==========================================
// RUTAS DE PRODUCTOS (PROTEGIDAS CON requireAuth)
// ==========================================

// GET: Obtener productos calculando precio_venta dinámicamente
app.get('/api/productos', requireAuth, (req, res) => {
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
app.post('/api/productos', requireAuth, (req, res) => {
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
app.put('/api/productos/:id', requireAuth, (req, res) => {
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