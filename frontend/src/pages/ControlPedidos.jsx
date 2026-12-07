import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './Cocina.css';
import { apiUrl } from '../api';

export default function Cocina() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const token = localStorage.getItem('token');

  let usuario = null;
  try {
    usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
  } catch {
    usuario = null;
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login', { replace: true });
  };

  const cargarPedidosCocina = useCallback(() => {
    fetch(apiUrl('/api/orders/cocina'), {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    })
      .then((res) => res.json())
      .then((data) => {
        setPedidos(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error al cargar pedidos para cocina:', err);
        setLoading(false);
      });
  }, [token]);

  useEffect(() => {
    cargarPedidosCocina();
    const intervalo = setInterval(cargarPedidosCocina, 10000);
    return () => clearInterval(intervalo);
  }, [cargarPedidosCocina]);

  const cambiarEstado = (idPedido, nuevoEstado) => {
    fetch(apiUrl(`/api/orders/${idPedido}/estado`), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ estado: nuevoEstado })
    })
      .then((res) => res.json())
      .then(() => {
        cargarPedidosCocina();
      })
      .catch((err) => console.error('Error al actualizar estado:', err));
  };

  const resumenEstados = useMemo(() => {
    return pedidos.reduce(
      (acc, ped) => {
        const estado = String(ped.estado || '').toLowerCase().trim();
        if (estado === 'pendiente') acc.pendiente += 1;
        else if (estado === 'preparando') acc.preparando += 1;
        else if (estado === 'entregado') acc.entregado += 1;
        return acc;
      },
      { pendiente: 0, preparando: 0, entregado: 0 }
    );
  }, [pedidos]);

  if (loading) {
  return <p className="cocina-carga">Cargando panel de cocina...</p>;
}

  return (
  <div className="cocina-container">
    <div className="cocina-header">
      <div>
        <h2>Panel de cocina</h2>
        <p>
          Cocinero: <strong>{usuario?.nombre || 'Cocina'}</strong>
        </p>
      </div>

      <button type="button" className="btn btn-secondary" onClick={handleLogout}>
        Cerrar sesión
      </button>
    </div>

    <div className="resumen-grid">
      <div className="resumen-item pendiente">
        <span>Pendientes</span>
        <strong>{resumenEstados.pendiente}</strong>
      </div>
      <div className="resumen-item preparando">
        <span>En preparación</span>
        <strong>{resumenEstados.preparando}</strong>
      </div>
      <div className="resumen-item entregado">
        <span>Entregados</span>
        <strong>{resumenEstados.entregado}</strong>
      </div>
    </div>

    <div className="pedidos-grid">
      {pedidos.length === 0 ? (
        <p className="sin-pedidos">No hay pedidos en este momento.</p>
      ) : (
        pedidos.map((pedido) => (
          <div key={pedido.id_pedido} className={`card-cocina ${pedido.estado}`}>
            <div className="card-header-cocina">
              <h3>Folio #{pedido.id_pedido}</h3>
              <span className={`badge-estatus ${pedido.estado}`}>
                {pedido.estado.toUpperCase()}
              </span>
            </div>

            <p className="fecha-pedido">
              Hora: {pedido.fecha ? new Date(pedido.fecha).toLocaleTimeString() : '--:--'}
            </p>

            <div className="productos-lista">
              <h4>Productos</h4>
              <ul>
                {pedido.productos &&
                  pedido.productos.map((item, index) => (
                    <li key={index}>
                      {item.cantidad}x {item.nombre}
                    </li>
                  ))}
              </ul>
            </div>

            <div className="acciones-cocina">
              {pedido.estado === 'pendiente' && (
                <button
                  className="btn-accion preparar"
                  onClick={() => cambiarEstado(pedido.id_pedido, 'preparando')}
                >
                  Iniciar preparación
                </button>
              )}
              {pedido.estado === 'preparando' && (
                <button
                  className="btn-accion entregar"
                  onClick={() => cambiarEstado(pedido.id_pedido, 'entregado')}
                >
                  Marcar entregado
                </button>
              )}
              {pedido.estado === 'entregado' && (
                <span className="texto-completado">Pedido finalizado</span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);
}