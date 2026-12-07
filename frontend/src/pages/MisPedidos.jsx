import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './MisPedidos.css';
import { apiUrl } from '../api';

export default function MisPedidos() {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);

  const token = localStorage.getItem('token');
  let usuario = null;
  try {
    usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
  } catch {
    usuario = null;
  }

  const idUsuarioActual = usuario?.id_usuario;

  useEffect(() => {
    if (!idUsuarioActual) {
      setLoading(false);
      navigate('/login', { replace: true });
      return;
    }

    setLoading(true);
    fetch(apiUrl(`/api/orders/user/${idUsuarioActual}`), {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error('Error al obtener pedidos');
        return res.json();
      })
      .then((data) => {
        setPedidos(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error al cargar pedidos:', err);
        setLoading(false);
      });
  }, [idUsuarioActual, token, navigate]);

  if (loading) return <p className="estado-carga">Cargando tus pedidos...</p>;

  return (
  <div className="mis-pedidos-container">
    <div className="mis-pedidos-header">
      <span>
        Alumno: <strong>{usuario?.nombre || 'Usuario'}</strong>
      </span>
      <Link to="/" className="btn btn-secondary">
        Volver al menú
      </Link>
    </div>

    <h2>Mis pedidos</h2>

    {pedidos.length === 0 ? (
      <p className="estado-vacio">No tienes pedidos registrados todavía.</p>
    ) : (
      <div className="lista-pedidos">
        {pedidos.map((ped) => (
          <div key={ped.id_pedido} className="card-pedido">
            <div>
              <strong>Folio: #{ped.id_pedido}</strong>
              <p>{new Date(ped.fecha).toLocaleString()}</p>
              <p>
                Estatus: <span className={`badge ${ped.estado}`}>{ped.estado}</span>
              </p>
            </div>
            <div className="pedido-footer">
              <span className="total">Total: ${Number(ped.total).toFixed(2)}</span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setPedidoSeleccionado(ped)}
              >
                Ver ticket
              </button>
            </div>
          </div>
        ))}
      </div>
    )}

    {/* Ticket digital */}
    {pedidoSeleccionado && (
      <div className="modal-overlay" onClick={() => setPedidoSeleccionado(null)}>
        <div className="ticket-modal" onClick={(e) => e.stopPropagation()}>
          <h3>Cafetería Escolar Rubén Darío</h3>
          <p>
            <strong>Ticket de compra</strong>
          </p>
          <hr />
          <p>
            <strong>Folio:</strong> #{pedidoSeleccionado.id_pedido}
          </p>
          <p>
            <strong>Fecha:</strong> {new Date(pedidoSeleccionado.fecha).toLocaleString()}
          </p>
          <p>
            <strong>Estado:</strong> {pedidoSeleccionado.estado}
          </p>
          <p>
            <strong>Método de pago:</strong> {pedidoSeleccionado.metodo_pago}
          </p>
          <hr />
          <div className="ticket-productos">
            {pedidoSeleccionado.productos?.map((prod, idx) => (
              <div key={idx} className="ticket-item">
                <span>
                  {prod.cantidad}x {prod.nombre}
                </span>
                <span>${(prod.cantidad * prod.precio_unitario).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <hr />
          <h4>Total a pagar: ${Number(pedidoSeleccionado.total).toFixed(2)}</h4>
          <p className="gracias">¡Gracias por tu compra!</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setPedidoSeleccionado(null)}
          >
            Cerrar ticket
          </button>
        </div>
      </div>
    )}
  </div>
);
}