import { Navigate } from 'react-router-dom';

export default function RutaProtegida({ children, rolesPermitidos }) {
  const token = localStorage.getItem('token');
  const rawUsuario = localStorage.getItem('usuario');

  let usuario = null;
  try {
    usuario = rawUsuario ? JSON.parse(rawUsuario) : null;
  } catch {
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    usuario = null;
  }

  if (!token || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && rolesPermitidos.length > 0) {
    const rolActual = String(usuario.rol || '').toLowerCase().trim();
    const permitidos = rolesPermitidos.map((r) => String(r).toLowerCase().trim());

    if (!permitidos.includes(rolActual)) {
      return <Navigate to={rolActual === 'cocina' || rolActual === 'admin' ? '/Control' : '/'} replace />;
    }
  }

  return children;
}