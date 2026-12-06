import jwt from 'jsonwebtoken';

export const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Acceso denegado. Token no proporcionado.' });
  }

  try {
    const usuarioVerificado = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = usuarioVerificado;
    next(); // Pasa al siguiente controlador
  } catch (error) {
    res.status(403).json({ message: 'Token inválido o expirado.' });
  }
};

export const autorizarRol = (...rolesPermitidos) => {
  const permitidosNormalizados = rolesPermitidos.map((rol) => rol.toLowerCase().trim());

  return (req, res, next) => {
    if (!req.usuario || !req.usuario.rol) {
      return res.status(403).json({ message: 'Acceso denegado. Rol no identificado.' });
    }

    const rolUsuario = String(req.usuario.rol).toLowerCase().trim();
    if (!permitidosNormalizados.includes(rolUsuario)) {
      return res.status(403).json({ message: 'No tienes permisos para acceder a este recurso.' });
    }

    next();
  };
};