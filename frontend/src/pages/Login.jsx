import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';
import { apiUrl } from '../api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setCargando(true);
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Credenciales inválidas.');
        return;
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      if (data.usuario) {
        localStorage.setItem('usuario', JSON.stringify(data.usuario));
      }

     const rol = String(data.usuario?.rol || 'Alumno').toLowerCase().trim();
      if (rol === 'admin') {
       navigate('/Admin', { replace: true });
      } else if (rol === 'cocina') {
       navigate('/Control', { replace: true });
      } else {
       navigate('/', { replace: true });
    }
    } catch {
      setError('No se pudo conectar con el servidor. Verifica que el backend esté encendido.');
    } finally {
      setCargando(false);
    }
  };

 return (
  <div className="auth-page">
    <div className="auth-card">
      <h2>Cafetería Escolar Rubén Darío</h2>
      <p className="auth-subtitle">Inicia sesión para continuar</p>

      {error && <p className="auth-error">{error}</p>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="field">
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="ejemplo@escuela.com"
          />
        </div>

        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={cargando} className="btn btn-primary">
          {cargando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>
      </form>

      <p className="auth-footer">
        ¿No tienes cuenta? <Link to="/registro">Crear cuenta</Link>
      </p>
    </div>
  </div>
);
}