import { useState, useEffect } from 'react';
import './Menu.css';
import { Link, useNavigate } from 'react-router-dom';



export default function Menu() {
  const [productos, setProductos] = useState([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todos');
  const [carrito, setCarrito] = useState([]);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const [recarga, setRecarga] = useState(0);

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
  // Cargar productos desde el Backend de Express/MySQL
  useEffect(() => {
    const cargarProductos = async () => {
      try {
        setLoading(true);
        const url =
          categoriaSeleccionada === 'Todos'
            ? 'http://localhost:5000/api/products'
            : `http://localhost:5000/api/products?categoria=${categoriaSeleccionada}`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('Error al obtener la lista de productos.');

        const data = await res.json();
        setProductos(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    cargarProductos();
  }, [categoriaSeleccionada, recarga]);


  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
    }, [aviso]);

  // Funciones del Carrito
  const agregarAlCarrito = (producto) => {
  const stock = Number(producto.stock);
  const enCarrito =
    carrito.find((item) => item.id_producto === producto.id_producto)?.cantidad || 0;

  if (enCarrito >= stock) {
    setAviso({
      tipo: 'error',
      texto: `Solo hay ${stock} disponibles de ${producto.nombre}.`
    });
    return;
  }

  setCarrito((prev) => {
    const existe = prev.find((item) => item.id_producto === producto.id_producto);
    if (existe) {
      return prev.map((item) =>
        item.id_producto === producto.id_producto
          ? { ...item, cantidad: item.cantidad + 1 }
          : item
      );
    }
    return [...prev, { ...producto, cantidad: 1 }];
  });
};

const modificarCantidad = (id_producto, delta) => {
  setCarrito((prev) =>
    prev
      .map((item) => {
        if (item.id_producto === id_producto) {
          const nuevaCantidad = item.cantidad + delta;
          if (delta > 0 && nuevaCantidad > Number(item.stock)) return item;
          return nuevaCantidad > 0 ? { ...item, cantidad: nuevaCantidad } : null;
        }
        return item;
      })
      .filter(Boolean)
  );
};

  const totalPedido = carrito.reduce(
    (acc, item) => acc + Number(item.precio) * item.cantidad,
    0
  );

  const confirmarPedido = async () => {
  if (carrito.length === 0) {
    setAviso({ tipo: 'error', texto: 'El carrito está vacío.' });
    return;
  }

  if (!usuario?.id_usuario) {
    navigate('/login', { replace: true });
    return;
  }

  const pedidoData = {
    id_usuario: usuario.id_usuario,
    total: totalPedido,
    metodo_pago: metodoPago,
    productos: carrito.map((item) => ({
      id_producto: item.id_producto,
      cantidad: item.cantidad,
      precio_unitario: Number(item.precio)
    }))
  };

  try {
    const res = await fetch('http://localhost:5000/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(pedidoData)
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.message || 'Error al registrar pedido');

    setAviso({
      tipo: 'ok',
      texto: `Pedido confirmado. Folio: #${data.id_pedido || 'registrado'}`
    });
        setCarrito([]);
    setMetodoPago('efectivo');
    setRecarga((r) => r + 1);   // pedido exitoso
  } catch (err) {
    setAviso({ tipo: 'error', texto: err.message });
    setRecarga((r) => r + 1);   // stock actualizado
    console.error(err);
  }
};

  return (
    <div>
      <header className="menu-header">
  <h1>Cafetería Escolar Rubén Darío</h1>
  <div className="user-info">
    <span>Hola, <strong>{usuario?.nombre || 'Alumno'}</strong></span>
    <Link to="/MisPedidos" className="btn btn-secondary">
      Mis Pedidos
    </Link>
    <button type="button" className="btn btn-secondary" onClick={handleLogout}>
      Cerrar sesión
    </button>
  </div>
</header>

      <div className="menu-container">
        <main>
          <div className="categories">
            {['Todos', 'Lonches', 'Bebidas', 'Snacks'].map((cat) => (
              <button
                key={cat}
                className={`cat-btn ${categoriaSeleccionada === cat ? 'active' : ''}`}
                onClick={() => setCategoriaSeleccionada(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading && <p>Cargando productos del catálogo...</p>}
          {error && <p style={{ color: 'red' }}>{error}</p>}

          {!loading && !error && (
            <div className="product-grid">
              {productos.length === 0 ? (
                <p>No hay productos disponibles en esta categoría.</p>
              ) : (
                productos.map((prod) => (
                  <div key={prod.id_producto} className="card">
                    <img
                      src={
                        prod.imagen ||
                        'https://via.placeholder.com/200x140?text=Sin+Imagen'
                      }
                      alt={prod.nombre}
                    />
                    <div className="card-body">
                      <div className="card-title">{prod.nombre}</div>
                      <div className="card-desc">{prod.descripcion}</div>
                      <div className="card-footer">
                        <span className="price">${Number(prod.precio).toFixed(2)}</span>
                        <button
                        className="btn-add"
                           onClick={() => agregarAlCarrito(prod)}
                           disabled={Number(prod.stock) <= 0}
                          >
                           {Number(prod.stock) <= 0 ? 'Agotado' : '+ Agregar'}
                       </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>

        {/* Resumen lateral de compra */}
        <aside className="cart-sidebar">
          <h2 className="cart-title">Tu Pedido</h2>

          {carrito.length === 0 ? (
            <p className="empty-cart">No has agregado productos al carrito.</p>
          ) : (
            <>
              {carrito.map((item) => (
                <div key={item.id_producto} className="cart-item">
                  <div>
                    <div>
                      <strong>{item.nombre}</strong>
                    </div>
                    <small style={{ color: '#64748b' }}>
                      ${Number(item.precio).toFixed(2)} c/u
                    </small>
                  </div>
                  <div className="cart-controls">
                    <button
                      className="btn-qty"
                      onClick={() => modificarCantidad(item.id_producto, -1)}
                    >
                      -
                    </button>
                    <span>{item.cantidad}</span>
                    <button
                      className="btn-qty"
                      onClick={() => modificarCantidad(item.id_producto, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <div className="payment-method" style={{ marginTop: '12px', marginBottom: '12px' }}>
                <label
                  htmlFor="metodoPago"
                  style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px' }}
                >
                  Método de pago:
                </label>
                <select
                  id="metodoPago"
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px'
                  }}
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="tarjeta">Tarjeta</option>
                  <option value="transferencia">Transferencia</option>
                </select>
              </div>

              <div className="cart-total">
                <span>Total:</span>
                <span>${totalPedido.toFixed(2)}</span>
              </div>

              <button className="btn-checkout" onClick={confirmarPedido}>
                Confirmar Pedido
              </button>
            </>
          )}
        </aside>
      </div>
          {aviso && (
      <div className={`toast ${aviso.tipo}`} role="status">
        {aviso.texto}
      </div>
    )}
  </div>
);
}