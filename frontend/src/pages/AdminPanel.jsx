import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminPanel.css';
import { apiUrl } from '../api';

const API_BASE = apiUrl('/api/admin');

const initialProductoForm = {
  id_producto: null,
  nombre: '',
  descripcion: '',
  precio: '',
  stock: '0',
  imagen: '',
  id_categoria: '',
  activo: true
};

const initialCategoriaForm = {
  id_categoria: null,
  nombre: '',
  descripcion: ''
};

const initialUsuarioForm = {
  id_usuario: null,
  nombre: '',
  email: '',
  password: '',
  id_rol: ''
};

const initialRolForm = {
  id_rol: null,
  nombre: ''
};

const dinero = (n) => `$${Number(n).toFixed(2)}`;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (s) => {
  const [anio, mes, dia] = s.split('-');
  return `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
};

export default function AdminPanel() {
  const navigate = useNavigate();
  const [tabActiva, setTabActiva] = useState('productos');

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);

  const [formProducto, setFormProducto] = useState(initialProductoForm);
  const [formCategoria, setFormCategoria] = useState(initialCategoriaForm);
  const [formUsuario, setFormUsuario] = useState(initialUsuarioForm);
  const [formRol, setFormRol] = useState(initialRolForm);
  
  const [reporte, setReporte] = useState(null);
  const [rango, setRango] = useState({ desde: '', hasta: '' });
  const [cargandoReporte, setCargandoReporte] = useState(false);

  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const token = localStorage.getItem('token');
  let usuarioActual = null;
  try {
    usuarioActual = JSON.parse(localStorage.getItem('usuario') || 'null');
  } catch {
    usuarioActual = null;
  }

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }),
    [token]
  );

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/login', { replace: true });
  };

  const cargarTodo = useCallback(async () => {
    setLoading(true);
    setMensaje({ tipo: '', texto: '' });
    try {
      const [resProd, resCat, resUsr, resRol] = await Promise.all([
        fetch(`${API_BASE}/products`, { headers: authHeaders() }),
        fetch(`${API_BASE}/categories`, { headers: authHeaders() }),
        fetch(`${API_BASE}/users`, { headers: authHeaders() }),
        fetch(`${API_BASE}/roles`, { headers: authHeaders() })
      ]);

      const [dataProd, dataCat, dataUsr, dataRol] = await Promise.all([
        resProd.json(),
        resCat.json(),
        resUsr.json(),
        resRol.json()
      ]);

      if (!resProd.ok) throw new Error(dataProd.message || 'Error al cargar productos');
      if (!resCat.ok) throw new Error(dataCat.message || 'Error al cargar categorías');
      if (!resUsr.ok) throw new Error(dataUsr.message || 'Error al cargar usuarios');
      if (!resRol.ok) throw new Error(dataRol.message || 'Error al cargar roles');

      setProductos(Array.isArray(dataProd) ? dataProd : []);
      setCategorias(Array.isArray(dataCat) ? dataCat : []);
      setUsuarios(Array.isArray(dataUsr) ? dataUsr : []);
      setRoles(Array.isArray(dataRol) ? dataRol : []);

      setFormProducto((prev) => ({
        ...prev,
        id_categoria: prev.id_categoria || (dataCat[0]?.id_categoria ?? '')
      }));
      setFormUsuario((prev) => ({
        ...prev,
        id_rol: prev.id_rol || (dataRol[0]?.id_rol ?? '')
      }));
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // Productos
  const guardarProducto = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });

    const esEdicion = Boolean(formProducto.id_producto);
    const url = esEdicion
      ? `${API_BASE}/products/${formProducto.id_producto}`
      : `${API_BASE}/products`;

    try {
      const res = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          nombre: formProducto.nombre,
          descripcion: formProducto.descripcion,
          precio: Number(formProducto.precio),
          stock: Number(formProducto.stock),
          imagen: formProducto.imagen,
          id_categoria: Number(formProducto.id_categoria),
          activo: formProducto.activo ? 1 : 0
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar producto');

      setFormProducto({
        ...initialProductoForm,
        id_categoria: categorias[0]?.id_categoria ?? ''
      });
      setMensaje({
        tipo: 'ok',
        texto: esEdicion ? 'Producto actualizado.' : 'Producto creado.'
      });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  const editarProducto = (prod) => {
    setFormProducto({
      id_producto: prod.id_producto,
      nombre: prod.nombre || '',
      descripcion: prod.descripcion || '',
      precio: prod.precio ?? '',
      stock: prod.stock ?? 0,
      imagen: prod.imagen || '',
      id_categoria: prod.id_categoria ?? '',
      activo: Boolean(prod.activo)
    });
  };

  const eliminarProducto = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      const res = await fetch(`${API_BASE}/products/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al eliminar producto');
      setMensaje({ tipo: 'ok', texto: 'Producto eliminado.' });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  // Categorias
  const guardarCategoria = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });

    const esEdicion = Boolean(formCategoria.id_categoria);
    const url = esEdicion
      ? `${API_BASE}/categories/${formCategoria.id_categoria}`
      : `${API_BASE}/categories`;

    try {
      const res = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          nombre: formCategoria.nombre,
          descripcion: formCategoria.descripcion
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar categoría');

      setFormCategoria(initialCategoriaForm);
      setMensaje({
        tipo: 'ok',
        texto: esEdicion ? 'Categoría actualizada.' : 'Categoría creada.'
      });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  const editarCategoria = (cat) => {
    setFormCategoria({
      id_categoria: cat.id_categoria,
      nombre: cat.nombre || '',
      descripcion: cat.descripcion || ''
    });
  };

  const eliminarCategoria = async (id) => {
    if (!window.confirm('¿Eliminar esta categoría?')) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      const res = await fetch(`${API_BASE}/categories/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al eliminar categoría');
      setMensaje({ tipo: 'ok', texto: 'Categoría eliminada.' });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  // Usuarios
  const guardarUsuario = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });

    const esEdicion = Boolean(formUsuario.id_usuario);
    const url = esEdicion
      ? `${API_BASE}/users/${formUsuario.id_usuario}`
      : `${API_BASE}/users`;

    const payload = {
      nombre: formUsuario.nombre,
      email: formUsuario.email,
      id_rol: Number(formUsuario.id_rol)
    };
    if (!esEdicion || formUsuario.password.trim()) {
      payload.password = formUsuario.password;
    }

    try {
      const res = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar usuario');

      setFormUsuario({
        ...initialUsuarioForm,
        id_rol: roles[0]?.id_rol ?? ''
      });
      setMensaje({
        tipo: 'ok',
        texto: esEdicion ? 'Usuario actualizado.' : 'Usuario creado.'
      });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  const editarUsuario = (usr) => {
    setFormUsuario({
      id_usuario: usr.id_usuario,
      nombre: usr.nombre || '',
      email: usr.email || '',
      password: '',
      id_rol: usr.id_rol ?? ''
    });
  };

  const eliminarUsuario = async (id) => {
    if (!window.confirm('¿Eliminar este usuario?')) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      const res = await fetch(`${API_BASE}/users/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al eliminar usuario');
      setMensaje({ tipo: 'ok', texto: 'Usuario eliminado.' });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  // Roles
  const guardarRol = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });

    const esEdicion = Boolean(formRol.id_rol);
    const url = esEdicion ? `${API_BASE}/roles/${formRol.id_rol}` : `${API_BASE}/roles`;

    try {
      const res = await fetch(url, {
        method: esEdicion ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ nombre: formRol.nombre })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al guardar rol');

      setFormRol(initialRolForm);
      setMensaje({
        tipo: 'ok',
        texto: esEdicion ? 'Rol actualizado.' : 'Rol creado.'
      });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  const editarRol = (r) => {
    setFormRol({
      id_rol: r.id_rol,
      nombre: r.nombre || ''
    });
  };

  const eliminarRol = async (id) => {
    if (!window.confirm('¿Eliminar este rol?')) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      const res = await fetch(`${API_BASE}/roles/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al eliminar rol');
      setMensaje({ tipo: 'ok', texto: 'Rol eliminado.' });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  };

  // Reportes
const cargarReporte = useCallback(
  async (desde = '', hasta = '') => {
    setCargandoReporte(true);
    try {
      const params = new URLSearchParams();
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);

      const res = await fetch(`${API_BASE}/reports/sales?${params}`, {
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error al cargar el reporte');

      setReporte(data);
      setRango({ desde: data.rango.desde, hasta: data.rango.hasta });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setCargandoReporte(false);
    }
  },
  [authHeaders]
);

// Cargar el reporte la primera vez que se abre la pestaña
useEffect(() => {
  if (tabActiva === 'reportes' && !reporte) cargarReporte();
}, [tabActiva, reporte, cargarReporte]);

const maxDia = reporte ? Math.max(...reporte.por_dia.map((d) => d.total), 1) : 1;
// PDF del reporte
const generarPDF = async () => {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;

  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const margen = 40;
  const colorAcento = [180, 83, 9];
  let y = 50;

  // Encabezado
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Cafetería Escolar Rubén Darío', margen, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('Reporte de ventas', margen, y + 20);

  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text(
    `Periodo: ${fechaCorta(reporte.rango.desde)} al ${fechaCorta(reporte.rango.hasta)}`,
    margen,
    y + 38
  );
  doc.text(`Generado: ${new Date().toLocaleString('es-MX')}`, margen, y + 52);
  doc.text('Solo se incluyen pedidos entregados.', margen, y + 66);
  doc.setTextColor(0);
  y += 92;

  // Cada sección: título + tabla
  const seccion = (titulo, head, body) => {
    if (y > 650) {
      doc.addPage();
      y = 50;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(titulo, margen, y);

    const columnStyles = {};
    head.slice(1).forEach((_, i) => {
      columnStyles[i + 1] = { halign: 'right' };
    });

    autoTable(doc, {
      startY: y + 8,
     head: [
        head.map((h, i) =>
          i === 0 ? h : { content: h, styles: { halign: 'right' } }
        )
      ],
      body,
      theme: 'striped',
      headStyles: { fillColor: colorAcento },
      styles: { fontSize: 10 },
      columnStyles,
      margin: { left: margen, right: margen }
    });
    y = doc.lastAutoTable.finalY + 24;
  };

  seccion('Resumen', ['Concepto', 'Valor'], [
    ['Total vendido', dinero(reporte.resumen.total)],
    ['Pedidos entregados', String(reporte.resumen.pedidos)],
    ['Ticket promedio', dinero(reporte.resumen.ticket_promedio)]
  ]);

  seccion(
    'Ventas por día',
    ['Fecha', 'Pedidos', 'Total'],
    reporte.por_dia.map((d) => [fechaCorta(d.dia), String(d.pedidos), dinero(d.total)])
  );

  seccion(
    'Productos más vendidos',
    ['Producto', 'Unidades', 'Ingresos'],
    reporte.top_productos.map((p) => [p.nombre, String(p.unidades), dinero(p.ingresos)])
  );

  seccion(
    'Método de pago',
    ['Método', 'Pedidos', 'Total'],
    reporte.por_metodo.map((m) => [
      m.metodo.charAt(0).toUpperCase() + m.metodo.slice(1),
      String(m.pedidos),
      dinero(m.total)
    ])
  );

  // Número de página
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(130);
    doc.text(
      `Página ${i} de ${paginas}`,
      doc.internal.pageSize.getWidth() - margen,
      doc.internal.pageSize.getHeight() - 24,
      { align: 'right' }
    );
  }

  return { doc, nombre: `reporte-ventas-${reporte.rango.desde}_${reporte.rango.hasta}.pdf` };
};

const descargarPDF = async () => {
  try {
    const { doc, nombre } = await generarPDF();
    doc.save(nombre);
  } catch (err) {
    console.error(err);
    setMensaje({ tipo: 'error', texto: 'No se pudo generar el PDF.' });
  }
};

const compartirPDF = async () => {
  try {
    const { doc, nombre } = await generarPDF();
    const archivo = new File([doc.output('blob')], nombre, { type: 'application/pdf' });

    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({
        files: [archivo],
        title: 'Reporte de ventas',
        text: 'Reporte de ventas de la Cafetería Escolar Rubén Darío'
      });
    } else {
      doc.save(nombre);
      setMensaje({
        tipo: 'ok',
        texto: 'Este navegador no permite compartir archivos; se descargó el PDF.'
      });
    }
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error(err);
      setMensaje({ tipo: 'error', texto: 'No se pudo compartir el PDF.' });
    }
  }
};
  return (
  <div className="admin-container">
    <header className="admin-header">
      <div>
        <h2>Panel de administración</h2>
        <p>
          Administrador: <strong>{usuarioActual?.nombre || 'Admin'}</strong>
        </p>
      </div>

      <button type="button" className="btn btn-secondary" onClick={handleLogout}>
        Cerrar sesión
      </button>
    </header>

    {/* Resumen */}
    <div className="admin-resumen">
      <div className="admin-stat">
        <span>Productos</span>
        <strong>{productos.length}</strong>
      </div>
      <div className="admin-stat">
        <span>Categorías</span>
        <strong>{categorias.length}</strong>
      </div>
      <div className="admin-stat">
        <span>Usuarios</span>
        <strong>{usuarios.length}</strong>
      </div>
      <div className="admin-stat">
        <span>Roles</span>
        <strong>{roles.length}</strong>
      </div>
    </div>

    {/* Pestañas */}
    <div className="admin-tabs">
      {[
        { id: 'productos', label: 'Productos' },
        { id: 'categorias', label: 'Categorías' },
        { id: 'usuarios', label: 'Usuarios' },
        { id: 'roles', label: 'Roles' },
        { id: 'reportes', label: 'Reportes' }

      ].map((t) => (
        <button
          key={t.id}
          type="button"
          className={`admin-tab ${tabActiva === t.id ? 'active' : ''}`}
          onClick={() => setTabActiva(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>

    {mensaje.texto && (
      <div className={`admin-mensaje ${mensaje.tipo}`}>{mensaje.texto}</div>
    )}

    {loading ? (
      <p className="admin-carga">Cargando información administrativa...</p>
    ) : (
      <>
        {/* Productos */}
        {tabActiva === 'productos' && (
          <section>
            <form onSubmit={guardarProducto} className="admin-form">
              <input
                type="text"
                placeholder="Nombre del producto"
                value={formProducto.nombre}
                onChange={(e) => setFormProducto({ ...formProducto, nombre: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Descripción"
                value={formProducto.descripcion}
                onChange={(e) => setFormProducto({ ...formProducto, descripcion: e.target.value })}
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Precio"
                value={formProducto.precio}
                onChange={(e) => setFormProducto({ ...formProducto, precio: e.target.value })}
                required
              />
              <input
                type="number"
                min="0"
                placeholder="Stock"
                value={formProducto.stock}
                onChange={(e) => setFormProducto({ ...formProducto, stock: e.target.value })}
                required
              />
              <select
                value={formProducto.id_categoria}
                onChange={(e) => setFormProducto({ ...formProducto, id_categoria: e.target.value })}
                required
              >
                <option value="">Selecciona categoría</option>
                {categorias.map((c) => (
                  <option key={c.id_categoria} value={c.id_categoria}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="URL de imagen"
                value={formProducto.imagen}
                onChange={(e) => setFormProducto({ ...formProducto, imagen: e.target.value })}
              />
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={formProducto.activo}
                  onChange={(e) => setFormProducto({ ...formProducto, activo: e.target.checked })}
                />
                Activo
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {formProducto.id_producto ? 'Actualizar' : 'Agregar'}
                </button>
                {formProducto.id_producto && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      setFormProducto({
                        ...initialProductoForm,
                        id_categoria: categorias[0]?.id_categoria ?? ''
                      })
                    }
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="tabla-wrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((p) => (
                    <tr key={p.id_producto}>
                      <td>{p.id_producto}</td>
                      <td>{p.nombre}</td>
                      <td>{p.categoria || p.id_categoria}</td>
                      <td>${Number(p.precio).toFixed(2)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <span className={`pill ${p.activo ? 'activo' : 'inactivo'}`}>
                          {p.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => editarProducto(p)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => eliminarProducto(p.id_producto)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Categorías */}
        {tabActiva === 'categorias' && (
          <section>
            <form onSubmit={guardarCategoria} className="admin-form admin-form-inline">
              <input
                type="text"
                placeholder="Nombre de categoría"
                value={formCategoria.nombre}
                onChange={(e) => setFormCategoria({ ...formCategoria, nombre: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Descripción"
                value={formCategoria.descripcion}
                onChange={(e) =>
                  setFormCategoria({ ...formCategoria, descripcion: e.target.value })
                }
              />
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {formCategoria.id_categoria ? 'Actualizar' : 'Agregar'}
                </button>
                {formCategoria.id_categoria && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFormCategoria(initialCategoriaForm)}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="tabla-wrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {categorias.map((c) => (
                    <tr key={c.id_categoria}>
                      <td>{c.id_categoria}</td>
                      <td>{c.nombre}</td>
                      <td>{c.descripcion}</td>
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => editarCategoria(c)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => eliminarCategoria(c.id_categoria)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Usuarios */}
        {tabActiva === 'usuarios' && (
          <section>
            <form onSubmit={guardarUsuario} className="admin-form">
              <input
                type="text"
                placeholder="Nombre completo"
                value={formUsuario.nombre}
                onChange={(e) => setFormUsuario({ ...formUsuario, nombre: e.target.value })}
                required
              />
              <input
                type="email"
                placeholder="Correo electrónico"
                value={formUsuario.email}
                onChange={(e) => setFormUsuario({ ...formUsuario, email: e.target.value })}
                required
              />
              <input
                type="password"
                placeholder={
                  formUsuario.id_usuario ? 'Nueva contraseña (opcional)' : 'Contraseña'
                }
                value={formUsuario.password}
                onChange={(e) => setFormUsuario({ ...formUsuario, password: e.target.value })}
                required={!formUsuario.id_usuario}
              />
              <select
                value={formUsuario.id_rol}
                onChange={(e) => setFormUsuario({ ...formUsuario, id_rol: e.target.value })}
                required
              >
                <option value="">Selecciona rol</option>
                {roles.map((r) => (
                  <option key={r.id_rol} value={r.id_rol}>
                    {r.nombre}
                  </option>
                ))}
              </select>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {formUsuario.id_usuario ? 'Actualizar' : 'Agregar'}
                </button>
                {formUsuario.id_usuario && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      setFormUsuario({
                        ...initialUsuarioForm,
                        id_rol: roles[0]?.id_rol ?? ''
                      })
                    }
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="tabla-wrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((u) => (
                    <tr key={u.id_usuario}>
                      <td>{u.id_usuario}</td>
                      <td>{u.nombre}</td>
                      <td>{u.email}</td>
                      <td>{u.rol || u.id_rol}</td>
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => editarUsuario(u)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => eliminarUsuario(u.id_usuario)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {/* Roles */}
        {tabActiva === 'roles' && (
          <section>
            <form onSubmit={guardarRol} className="admin-form admin-form-inline">
              <input
                type="text"
                placeholder="Nombre del rol (ej. Admin, Cocina, Alumno)"
                value={formRol.nombre}
                onChange={(e) => setFormRol({ ...formRol, nombre: e.target.value })}
                required
              />
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {formRol.id_rol ? 'Actualizar' : 'Agregar'}
                </button>
                {formRol.id_rol && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFormRol(initialRolForm)}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            <div className="tabla-wrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => (
                    <tr key={r.id_rol}>
                      <td>{r.id_rol}</td>
                      <td>{r.nombre}</td>
                      <td>
                        <div className="acciones-fila">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => editarRol(r)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => eliminarRol(r.id_rol)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Reportes */}
        {tabActiva === 'reportes' && (
          <section>
            <form
              className="admin-form admin-form-inline"
              onSubmit={(e) => {
                e.preventDefault();
                cargarReporte(rango.desde, rango.hasta);
              }}
            >
              <label className="filtro-fecha">
                Desde
                <input
                  type="date"
                  value={rango.desde}
                  max={rango.hasta || undefined}
                  onChange={(e) => setRango({ ...rango, desde: e.target.value })}
                  required
                />
              </label>
              <label className="filtro-fecha">
                Hasta
                <input
                  type="date"
                  value={rango.hasta}
                  min={rango.desde || undefined}
                  onChange={(e) => setRango({ ...rango, hasta: e.target.value })}
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={cargandoReporte}>
                {cargandoReporte ? 'Consultando...' : 'Consultar'}
        
              </button>
               <div className="form-actions reporte-acciones">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={descargarPDF}
                  disabled={!reporte || reporte.resumen.pedidos === 0}
                >
                  Descargar PDF
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={compartirPDF}
                  disabled={!reporte || reporte.resumen.pedidos === 0}
                >
                  Compartir
                </button>
              </div>
            </form>

            {!reporte ? (
              <p className="admin-carga">
                {cargandoReporte ? 'Cargando reporte...' : 'No se pudo cargar el reporte.'}
              </p>
            ) : (
              <>
                <div className="admin-resumen">
                  <div className="admin-stat">
                    <span>Total vendido</span>
                    <strong>{dinero(reporte.resumen.total)}</strong>
                  </div>
                  <div className="admin-stat">
                    <span>Pedidos entregados</span>
                    <strong>{reporte.resumen.pedidos}</strong>
                  </div>
                  <div className="admin-stat">
                    <span>Ticket promedio</span>
                    <strong>{dinero(reporte.resumen.ticket_promedio)}</strong>
                  </div>
                </div>

                {reporte.resumen.pedidos === 0 ? (
                  <p className="admin-carga">
                    No hay ventas entregadas en este rango de fechas.
                  </p>
                ) : (
                  <>
                    <h3 className="reporte-titulo">Ventas por día</h3>
                    <div className="barras">
                      {reporte.por_dia.map((d) => (
                        <div key={d.dia} className="barra-fila">
                          <span className="barra-etiqueta">{fechaCorta(d.dia)}</span>
                          <div className="barra-pista">
                            <div
                              className="barra-relleno"
                              style={{ width: `${(d.total / maxDia) * 100}%` }}
                            />
                          </div>
                          <span className="barra-valor">{dinero(d.total)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="reporte-grid">
                      <div>
                        <h3 className="reporte-titulo">Productos más vendidos</h3>
                        <div className="tabla-wrap">
                          <table className="tabla">
                            <thead>
                              <tr>
                                <th>Producto</th>
                                <th>Unidades</th>
                                <th>Ingresos</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reporte.top_productos.map((p) => (
                                <tr key={p.id_producto}>
                                  <td>{p.nombre}</td>
                                  <td>{p.unidades}</td>
                                  <td>{dinero(p.ingresos)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div>
                        <h3 className="reporte-titulo">Método de pago</h3>
                        <div className="tabla-wrap">
                          <table className="tabla">
                            <thead>
                              <tr>
                                <th>Método</th>
                                <th>Pedidos</th>
                                <th>Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {reporte.por_metodo.map((m) => (
                                <tr key={m.metodo}>
                                  <td className="cap">{m.metodo}</td>
                                  <td>{m.pedidos}</td>
                                  <td>{dinero(m.total)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        )}
      </>
    )}
  </div>
);
}