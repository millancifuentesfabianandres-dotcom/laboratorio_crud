require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'bikestore_clave_secreta_2026';

// Conexión a MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bikestore_db',
  waitForConnections: true,
  connectionLimit: 10
});

// Middlewares de autenticación y rol
function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.usuario = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Token inválido o expirado' });
  }
}

function soloAdmin(req, res, next) {
  if (!req.usuario || req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso restringido a administradores' });
  }
  next();
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, servicio: 'Bike Store API', puerto: process.env.PORT || 3000 });
});

// ================= PRODUCTOS (CRUD) =================
app.get('/api/productos', async (req, res, next) => {
  try {
    const { categoria, buscar } = req.query;
    let sql = 'SELECT * FROM productos WHERE 1=1';
    const params = [];

    if (categoria && categoria !== 'todos') {
      sql += ' AND categoria = ?';
      params.push(categoria.toLowerCase());
    }
    if (buscar && buscar.trim() !== '') {
      sql += ' AND (nombre LIKE ? OR descripcion LIKE ?)';
      params.push(`%${buscar.trim()}\%`, `\%${buscar.trim()}%`);
    }

    sql += ' ORDER BY id ASC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.get('/api/productos/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

app.post('/api/productos', verificarToken, soloAdmin, async (req, res, next) => {
  try {
    const { nombre, categoria, descripcion, precio, stock = 10, imagen_url } = req.body;
    if (!nombre || !categoria || precio === undefined || !imagen_url) {
      return res.status(400).json({ error: 'nombre, categoria, precio e imagen_url son obligatorios' });
    }
    if (!['bicicletas', 'componentes'].includes(categoria.toLowerCase())) {
      return res.status(400).json({ error: 'Categoría inválida (bicicletas o componentes)' });
    }

    const [result] = await pool.query(
      'INSERT INTO productos (nombre, categoria, descripcion, precio, stock, imagen_url) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre.trim(), categoria.toLowerCase(), descripcion || '', Number(precio), Number(stock), imagen_url.trim()]
    );

    res.status(201).json({ mensaje: 'Producto creado correctamente', id: result.insertId });
  } catch (err) {
    next(err);
  }
});

app.put('/api/productos/:id', verificarToken, soloAdmin, async (req, res, next) => {
  try {
    const { nombre, categoria, descripcion, precio, stock, imagen_url } = req.body;
    const [existe] = await pool.query('SELECT id FROM productos WHERE id = ?', [req.params.id]);
    if (existe.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    await pool.query(
      `UPDATE productos
       SET nombre = COALESCE(?, nombre),
           categoria = COALESCE(?, categoria),
           descripcion = COALESCE(?, descripcion),
           precio = COALESCE(?, precio),
           stock = COALESCE(?, stock),
           imagen_url = COALESCE(?, imagen_url)
       WHERE id = ?`,
      [nombre, categoria, descripcion, precio, stock, imagen_url, req.params.id]
    );

    res.json({ mensaje: 'Producto actualizado correctamente' });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/productos/:id', verificarToken, soloAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto eliminado correctamente' });
  } catch (err) {
    next(err);
  }
});

// ================= USUARIOS (REGISTRO Y LOGIN) =================
async function manejarRegistro(req, res, next) {
  try {
    const { nombres, apellidos, celular, email, password } = req.body;
    if (!nombres || !apellidos || !celular || !email) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    const [existente] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email.trim()]);
    if (existente.length > 0) {
      return res.status(409).json({ error: 'Este correo ya está registrado' });
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;
    const [result] = await pool.query(
      'INSERT INTO usuarios (nombres, apellidos, celular, email, password) VALUES (?, ?, ?, ?, ?)',
      [nombres.trim(), apellidos.trim(), celular.trim(), email.trim(), passwordHash]
    );

    res.status(201).json({
      mensaje: 'Bienvenido a Bike store!!!',
      usuario: { id: result.insertId, nombres, apellidos, celular, email, rol: 'cliente' }
    });
  } catch (err) {
    next(err);
  }
}

async function manejarLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Ingresa email y contraseña' });
    }

    const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email.trim()]);
    if (rows.length === 0 || !rows[0].password) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const usuario = rows[0];
    const valido = await bcrypt.compare(password, usuario.password);
    if (!valido) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id: usuario.id,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        email: usuario.email,
        rol: usuario.rol
      }
    });
  } catch (err) {
    next(err);
  }
}

app.post('/api/registro', manejarRegistro);
app.post('/api/usuarios/registro', manejarRegistro);
app.post('/api/login', manejarLogin);
app.post('/api/usuarios/login', manejarLogin);

app.get('/api/usuarios', verificarToken, soloAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombres, apellidos, celular, email, rol, creado_en FROM usuarios ORDER BY id DESC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ================= CARRITO =================
app.get('/api/carrito/:sesionId', async (req, res, next) => {
  try {
    const { sesionId } = req.params;
    const [items] = await pool.query(
      `SELECT c.id, c.cantidad, p.id AS producto_id, p.nombre, p.categoria, p.precio, p.stock, p.imagen_url,
              (c.cantidad * p.precio) AS subtotal
       FROM carrito c
       INNER JOIN productos p ON c.producto_id = p.id
       WHERE c.sesion_id = ?`,
      [sesionId]
    );
    const total = items.reduce((acc, item) => acc + Number(item.subtotal), 0);
    res.json({ items, total });
  } catch (err) {
    next(err);
  }
});

app.post('/api/carrito', async (req, res, next) => {
  try {
    const { sesionId, productoId, cantidad = 1 } = req.body;
    if (!sesionId || !productoId) {
      return res.status(400).json({ error: 'Faltan datos del carrito' });
    }

    const [prod] = await pool.query('SELECT id, stock FROM productos WHERE id = ?', [productoId]);
    if (prod.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const [existing] = await pool.query(
      'SELECT id, cantidad FROM carrito WHERE sesion_id = ? AND producto_id = ?',
      [sesionId, productoId]
    );

    const nuevaCantidad = (existing.length > 0 ? existing[0].cantidad : 0) + Number(cantidad);
    if (nuevaCantidad > prod[0].stock) {
      return res.status(400).json({ error: `Stock insuficiente (disponible: ${prod[0].stock})` });
    }

    if (existing.length > 0) {
      await pool.query('UPDATE carrito SET cantidad = ? WHERE id = ?', [nuevaCantidad, existing[0].id]);
    } else {
      await pool.query(
        'INSERT INTO carrito (sesion_id, producto_id, cantidad) VALUES (?, ?, ?)',
        [sesionId, productoId, Number(cantidad)]
      );
    }

    res.status(201).json({ mensaje: 'Producto añadido' });
  } catch (err) {
    next(err);
  }
});

app.put('/api/carrito/:itemId', async (req, res, next) => {
  try {
    const { cantidad } = req.body;
    if (!cantidad || Number(cantidad) < 1) {
      return res.status(400).json({ error: 'La cantidad debe ser al menos 1' });
    }
    await pool.query('UPDATE carrito SET cantidad = ? WHERE id = ?', [Number(cantidad), req.params.itemId]);
    res.json({ mensaje: 'Cantidad actualizada' });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/carrito/:itemId', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM carrito WHERE id = ?', [req.params.itemId]);
    res.json({ mensaje: 'Producto eliminado del carrito' });
  } catch (err) {
    next(err);
  }
});

// ================= ÓRDENES / PAGOS =================
async function manejarPago(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { sesionId, usuarioId = null, nombres, apellidos, celular, tarjeta, cvc, caducidad, aceptaTerminos } = req.body;

    if (!aceptaTerminos) {
      return res.status(400).json({ error: 'Debes aceptar los términos y condiciones' });
    }
    if (!nombres || !apellidos || !celular || !tarjeta || !cvc || !caducidad) {
      return res.status(400).json({ error: 'Completa todos los datos de pago' });
    }

    await conn.beginTransaction();

    const [items] = await conn.query(
      `SELECT c.producto_id, c.cantidad, p.nombre, p.precio, p.stock
       FROM carrito c
       INNER JOIN productos p ON c.producto_id = p.id
       WHERE c.sesion_id = ? FOR UPDATE`,
      [sesionId]
    );

    if (items.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    for (const item of items) {
      if (item.stock < item.cantidad) {
        await conn.rollback();
        return res.status(400).json({
          error: `Stock insuficiente para ${item.nombre} (disponible:${item.stock})`
        });
      }
    }

    const total = items.reduce((sum, i) => sum + Number(i.precio) * i.cantidad, 0);
    const ultimos4 = String(tarjeta).replace(/\s+/g, '').slice(-4);

    const [ordenRes] = await conn.query(
      `INSERT INTO ordenes (sesion_id, usuario_id, nombres_comprador, apellidos_comprador, celular_comprador, tarjeta_ultimos4, total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sesionId, usuarioId, nombres.trim(), apellidos.trim(), celular.trim(), ultimos4, total]
    );

    for (const item of items) {
      await conn.query(
        'INSERT INTO detalle_ordenes (orden_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
        [ordenRes.insertId, item.producto_id, item.cantidad, item.precio]
      );
      await conn.query(
        'UPDATE productos SET stock = stock - ? WHERE id = ?',
        [item.cantidad, item.producto_id]
      );
    }

    await conn.query('DELETE FROM carrito WHERE sesion_id = ?', [sesionId]);
    await conn.commit();

    res.status(201).json({
      mensaje: 'Compra realizada con éxito',
      ordenId: ordenRes.insertId,
      total
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

app.post('/api/pagar', manejarPago);
app.post('/api/ordenes', manejarPago);

app.get('/api/ordenes', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ordenes ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.get('/api/ordenes/:id', async (req, res, next) => {
  try {
    const [orden] = await pool.query('SELECT * FROM ordenes WHERE id = ?', [req.params.id]);
    if (orden.length === 0) {
      return res.status(404).json({ error: 'Orden no encontrada' });
    }
    const [detalles] = await pool.query(
      `SELECT d.id, d.cantidad, d.precio_unitario, p.nombre, p.imagen_url
       FROM detalle_ordenes d
       INNER JOIN productos p ON d.producto_id = p.id
       WHERE d.orden_id = ?`,
      [req.params.id]
    );
    res.json({ orden: orden[0], productos: detalles });
  } catch (err) {
    next(err);
  }
});

// Middleware centralizado de errores
app.use((err, req, res, next) => {
  console.error('Error en servidor:', err);
  res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor Bike Store corriendo en http://localhost:${PORT}`);
});