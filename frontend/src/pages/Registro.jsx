import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Auth.css';
import { apiUrl } from '../api';

export default function Registro() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setCargando(true);
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombre.trim(),
          email: email.trim().toLowerCase(),
          password
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'No se pudo completar el registro.');
        return;
      }

      alert('Cuenta creada correctamente. Ahora puedes iniciar sesión.');
      navigate('/login', { replace: true });
    } catch {
      setError('No se pudo conectar con el servidor. Verifica que el backend esté encendido.');
    } finally {
      setCargando(false);
    }
  };

  return (
  <div className="auth-page">
    <div className="auth-card">
      <h2>Crear cuenta</h2>
      <p className="auth-subtitle">Cafetería Escolar Rubén Darío</p>

      {error && <p className="auth-error">{error}</p>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="field">
          <label htmlFor="nombre">Nombre completo</label>
          <input
            id="nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            placeholder="Tu nombre"
          />
        </div>

        <div className="field">
          <label htmlFor="regEmail">Correo electrónico</label>
          <input
            id="regEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="ejemplo@escuela.com"
          />
        </div>

        <div className="field">
          <label htmlFor="regPassword">Contraseña</label>
          <input
            id="regPassword"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Mínimo 6 caracteres"
          />
        </div>

        <div className="field">
          <label htmlFor="confirmarPassword">Confirmar contraseña</label>
          <input
            id="confirmarPassword"
            type="password"
            value={confirmarPassword}
            onChange={(e) => setConfirmarPassword(e.target.value)}
            required
            placeholder="Repite tu contraseña"
          />
        </div>

        <button type="submit" disabled={cargando} className="btn btn-primary">
          {cargando ? 'Registrando...' : 'Registrarse'}
        </button>
      </form>

      <p className="auth-footer">
        ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
      </p>
    </div>
  </div>
);
}