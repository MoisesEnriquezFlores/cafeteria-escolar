import pool from '../config/db.js';

// Obtener todos los productos (con opción de filtrar por categoría o búsqueda)
export const obtenerProductos = async (req, res) => {
  try {
    const { categoria, buscar } = req.query;
    let query = `
      SELECT p.*, c.nombre AS categoria_nombre 
      FROM producto p 
      JOIN categoria c ON p.id_categoria = c.id_categoria 
      WHERE p.activo = TRUE
    `;
    const params = [];

    if (categoria && categoria !== 'Todos') {
      query += ' AND c.nombre = ?';
      params.push(categoria);
    }

    if (buscar) {
      query += ' AND (p.nombre LIKE ? OR p.descripcion LIKE ?)';
      params.push(`%${buscar}%`, `%${buscar}%`);
    }

    query += ' ORDER BY p.id_producto DESC';

    const [productos] = await pool.query(query, params);
    res.json(productos);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ message: 'Error interno al consultar el catálogo de productos.' });
  }
};

// Obtener un solo producto por ID
export const obtenerProductoPorId = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM producto WHERE id_producto = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado.' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Error al consultar el producto.' });
  }
};

// Crear nuevo producto 
export const crearProducto = async (req, res) => {
  const { nombre, descripcion, precio, stock, imagen, id_categoria } = req.body;

  if (!nombre || !precio || !id_categoria) {
    return res.status(400).json({ message: 'Nombre, precio y categoría son campos obligatorios.' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO producto (nombre, descripcion, precio, stock, imagen, id_categoria) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, descripcion, precio, stock || 0, imagen || '', id_categoria]
    );

    res.status(201).json({
      message: 'Producto creado exitosamente.',
      id_producto: result.insertId
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ message: 'Error en el servidor al registrar el producto.' });
  }
};