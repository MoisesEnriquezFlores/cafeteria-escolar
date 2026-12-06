import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Registro de usuarios (siempre rol Alumno = 3 en registro público)
export const registrarUsuario = async (req, res) => {
  const { nombre, email, password } = req.body;

  if (!nombre || !email || !password) {
    return res.status(400).json({ message: 'Todos los campos obligatorios deben ser llenados.' });
  }

  const nombreLimpio = nombre.trim();
  const emailLimpio = email.trim().toLowerCase();

  if (password.length < 6) {
    return res.status(400).json({ message: 'La contraseña debe tener al menos 6 caracteres.' });
  }

  try {
    const [existente] = await pool.query(
      'SELECT id_usuario FROM usuario WHERE LOWER(email) = ? LIMIT 1',
      [emailLimpio]
    );

    if (existente.length > 0) {
      return res.status(409).json({ message: 'El correo electrónico ya está registrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordEncriptada = await bcrypt.hash(password, salt);
    const rolAlumnoId = 3;

    const [resultado] = await pool.query(
      'INSERT INTO usuario (nombre, email, password, id_rol) VALUES (?, ?, ?, ?)',
      [nombreLimpio, emailLimpio, passwordEncriptada, rolAlumnoId]
    );

    return res.status(201).json({
      message: 'Usuario registrado con éxito',
      usuario: {
        id_usuario: resultado.insertId,
        nombre: nombreLimpio,
        email: emailLimpio,
        rol: 'Alumno'
      }
    });
  } catch (error) {
    console.error('Error en registrarUsuario:', error);
    return res.status(500).json({ message: 'Error interno en el servidor' });
  }
};

// Login de usuarios
export const loginUsuario = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Ingresa tu correo y contraseña.' });
  }

  const emailLimpio = email.trim().toLowerCase();

  try {
    const [rows] = await pool.query(
      `SELECT u.id_usuario, u.nombre, u.email, u.password, r.nombre AS rol_nombre
       FROM usuario u
       JOIN rol r ON u.id_rol = r.id_rol
       WHERE LOWER(u.email) = ?
       LIMIT 1`,
      [emailLimpio]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    const usuario = rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password);

    if (!passwordValida) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    if (!process.env.JWT_SECRET) {
      console.error('Falta configurar JWT_SECRET en el entorno.');
      return res.status(500).json({ message: 'Error de configuración del servidor.' });
    }

    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, rol: usuario.rol_nombre },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.json({
      message: 'Autenticación exitosa',
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol_nombre
      }
    });
  } catch (error) {
    console.error('Error en loginUsuario:', error);
    return res.status(500).json({ message: 'Error en el proceso de autenticación' });
  }
};