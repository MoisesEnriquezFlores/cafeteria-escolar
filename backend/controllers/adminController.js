import bcrypt from 'bcryptjs';
import db from '../config/db.js';

// Roles
export const obtenerRoles = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id_rol, nombre FROM rol ORDER BY id_rol ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener roles:', error);
    res.status(500).json({ message: 'Error al obtener los roles.' });
  }
};

export const crearRol = async (req, res) => {
  const { nombre } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ message: 'El nombre del rol es obligatorio.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO rol (nombre) VALUES (?)',
      [nombre.trim()]
    );
    res.status(201).json({
      id_rol: result.insertId,
      nombre: nombre.trim()
    });
  } catch (error) {
    console.error('Error al crear rol:', error);
    res.status(500).json({ message: 'Error al crear el rol.' });
  }
};

export const actualizarRol = async (req, res) => {
  const { id } = req.params;
  const { nombre } = req.body;

  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ message: 'El nombre del rol es obligatorio.' });
  }

  try {
    const [result] = await db.query(
      'UPDATE rol SET nombre = ? WHERE id_rol = ?',
      [nombre.trim(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Rol no encontrado.' });
    }

    res.json({ message: 'Rol actualizado correctamente.' });
  } catch (error) {
    console.error('Error al actualizar rol:', error);
    res.status(500).json({ message: 'Error al actualizar el rol.' });
  }
};

export const eliminarRol = async (req, res) => {
  const { id } = req.params;

  try {
    const [usuariosConRol] = await db.query(
      'SELECT COUNT(*) AS total FROM usuario WHERE id_rol = ?',
      [id]
    );

    if (usuariosConRol[0].total > 0) {
      return res.status(400).json({
        message: 'No se puede eliminar el rol porque está asignado a uno o más usuarios.'
      });
    }

    const [result] = await db.query('DELETE FROM rol WHERE id_rol = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Rol no encontrado.' });
    }

    res.json({ message: 'Rol eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar rol:', error);
    res.status(500).json({ message: 'Error al eliminar el rol.' });
  }
};

// Usuarios
export const obtenerUsuariosAdmin = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id_usuario, u.nombre, u.email, u.id_rol, r.nombre AS rol, u.fecha_registro
       FROM usuario u
       LEFT JOIN rol r ON u.id_rol = r.id_rol
       ORDER BY u.id_usuario ASC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ message: 'Error al obtener los usuarios.' });
  }
};

export const crearUsuarioAdmin = async (req, res) => {
  const { nombre, email, password, id_rol } = req.body;

  if (!nombre || !nombre.trim() || !email || !email.trim() || !password || !id_rol) {
    return res.status(400).json({
      message: 'Nombre, correo, contraseña y rol son obligatorios.'
    });
  }

  const emailNormalizado = email.trim().toLowerCase();

  try {
    const [existente] = await db.query(
      'SELECT id_usuario FROM usuario WHERE email = ?',
      [emailNormalizado]
    );

    if (existente.length > 0) {
      return res.status(409).json({ message: 'Ese correo electrónico ya está registrado.' });
    }

    const passwordHasheada = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO usuario (nombre, email, password, id_rol) VALUES (?, ?, ?, ?)',
      [nombre.trim(), emailNormalizado, passwordHasheada, Number(id_rol)]
    );

    res.status(201).json({
      id_usuario: result.insertId,
      message: 'Usuario creado correctamente.'
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    res.status(500).json({ message: 'Error al crear el usuario.' });
  }
};

export const actualizarUsuarioAdmin = async (req, res) => {
  const { id } = req.params;
  const { nombre, email, password, id_rol } = req.body;

  if (!nombre || !nombre.trim() || !email || !email.trim() || !id_rol) {
    return res.status(400).json({
      message: 'Nombre, correo y rol son obligatorios.'
    });
  }

  const emailNormalizado = email.trim().toLowerCase();

  try {
    const [duplicado] = await db.query(
      'SELECT id_usuario FROM usuario WHERE email = ? AND id_usuario <> ?',
      [emailNormalizado, id]
    );

    if (duplicado.length > 0) {
      return res.status(409).json({ message: 'Otro usuario ya utiliza ese correo.' });
    }

    let result;
    if (password && password.trim().length > 0) {
      const passwordHasheada = await bcrypt.hash(password, 10);
      [result] = await db.query(
        'UPDATE usuario SET nombre = ?, email = ?, password = ?, id_rol = ? WHERE id_usuario = ?',
        [nombre.trim(), emailNormalizado, passwordHasheada, Number(id_rol), id]
      );
    } else {
      [result] = await db.query(
        'UPDATE usuario SET nombre = ?, email = ?, id_rol = ? WHERE id_usuario = ?',
        [nombre.trim(), emailNormalizado, Number(id_rol), id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    res.json({ message: 'Usuario actualizado correctamente.' });
  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({ message: 'Error al actualizar el usuario.' });
  }
};

export const eliminarUsuarioAdmin = async (req, res) => {
  const { id } = req.params;

  if (Number(id) === Number(req.usuario?.id_usuario)) {
    return res.status(400).json({ message: 'No puedes eliminar tu propia cuenta activa.' });
  }

  try {
    const [result] = await db.query('DELETE FROM usuario WHERE id_usuario = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    res.json({ message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({
      message: 'No se pudo eliminar el usuario (puede tener pedidos asociados).'
    });
  }
};

// Categorias
export const obtenerCategorias = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id_categoria, nombre, descripcion FROM categoria ORDER BY id_categoria ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    res.status(500).json({ message: 'Error al obtener las categorías.' });
  }
};

export const crearCategoria = async (req, res) => {
  const { nombre, descripcion = '' } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO categoria (nombre, descripcion) VALUES (?, ?)',
      [nombre.trim(), descripcion.trim()]
    );
    res.status(201).json({
      id_categoria: result.insertId,
      nombre: nombre.trim(),
      descripcion: descripcion.trim()
    });
  } catch (error) {
    console.error('Error al crear categoría:', error);
    res.status(500).json({ message: 'Error al crear la categoría.' });
  }
};

export const actualizarCategoria = async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion = '' } = req.body;

  if (!nombre || !nombre.trim()) {
    return res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
  }

  try {
    const [result] = await db.query(
      'UPDATE categoria SET nombre = ?, descripcion = ? WHERE id_categoria = ?',
      [nombre.trim(), descripcion.trim(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Categoría no encontrada.' });
    }

    res.json({ message: 'Categoría actualizada correctamente.' });
  } catch (error) {
    console.error('Error al actualizar categoría:', error);
    res.status(500).json({ message: 'Error al actualizar la categoría.' });
  }
};

export const eliminarCategoria = async (req, res) => {
  const { id } = req.params;

  try {
    const [productosAsociados] = await db.query(
      'SELECT COUNT(*) AS total FROM producto WHERE id_categoria = ?',
      [id]
    );

    if (productosAsociados[0].total > 0) {
      return res.status(400).json({
        message: 'No se puede eliminar la categoría porque tiene productos asignados.'
      });
    }

    const [result] = await db.query('DELETE FROM categoria WHERE id_categoria = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Categoría no encontrada.' });
    }

    res.json({ message: 'Categoría eliminada correctamente.' });
  } catch (error) {
    console.error('Error al eliminar categoría:', error);
    res.status(500).json({ message: 'Error al eliminar la categoría.' });
  }
};

// Productos
export const obtenerProductosAdmin = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id_producto, p.nombre, p.descripcion, p.precio, p.stock,
              p.imagen, p.id_categoria, c.nombre AS categoria, p.activo
       FROM producto p
       LEFT JOIN categoria c ON p.id_categoria = c.id_categoria
       ORDER BY p.id_producto DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ message: 'Error al obtener los productos.' });
  }
};

export const crearProducto = async (req, res) => {
  const {
    nombre,
    descripcion = '',
    precio,
    stock = 0,
    imagen = '',
    id_categoria,
    activo = 1
  } = req.body;

  if (!nombre || !nombre.trim() || precio === undefined || !id_categoria) {
    return res.status(400).json({
      message: 'Nombre, precio y categoría son obligatorios.'
    });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO producto (nombre, descripcion, precio, stock, imagen, id_categoria, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nombre.trim(),
        descripcion.trim(),
        Number(precio),
        Number(stock),
        imagen.trim(),
        Number(id_categoria),
        activo ? 1 : 0
      ]
    );

    res.status(201).json({
      id_producto: result.insertId,
      message: 'Producto creado correctamente.'
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ message: 'Error al crear el producto.' });
  }
};

export const actualizarProducto = async (req, res) => {
  const { id } = req.params;
  const {
    nombre,
    descripcion = '',
    precio,
    stock = 0,
    imagen = '',
    id_categoria,
    activo = 1
  } = req.body;

  if (!nombre || !nombre.trim() || precio === undefined || !id_categoria) {
    return res.status(400).json({
      message: 'Nombre, precio y categoría son obligatorios.'
    });
  }

  try {
    const [result] = await db.query(
      `UPDATE producto
       SET nombre = ?, descripcion = ?, precio = ?, stock = ?, imagen = ?, id_categoria = ?, activo = ?
       WHERE id_producto = ?`,
      [
        nombre.trim(),
        descripcion.trim(),
        Number(precio),
        Number(stock),
        imagen.trim(),
        Number(id_categoria),
        activo ? 1 : 0,
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Producto no encontrado.' });
    }

    res.json({ message: 'Producto actualizado correctamente.' });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ message: 'Error al actualizar el producto.' });
  }
};

export const eliminarProducto = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM producto WHERE id_producto = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Producto no encontrado.' });
    }

    res.json({ message: 'Producto eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ message: 'Error al eliminar el producto.' });
  }
};