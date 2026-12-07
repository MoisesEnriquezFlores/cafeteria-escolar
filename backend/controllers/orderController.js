import pool from '../config/db.js';

class ErrorPedido extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Controlador para crear un nuevo pedido
export const crearPedido = async (req, res) => {
  const { productos, metodo_pago = 'efectivo' } = req.body;
  const id_usuario = req.usuario.id_usuario; // viene del token

  if (!Array.isArray(productos) || productos.length === 0) {
    return res.status(400).json({ message: 'El carrito está vacío.' });
  }

  const METODOS_VALIDOS = ['efectivo', 'tarjeta', 'transferencia'];
  const metodoPagoFinal = String(metodo_pago).trim().toLowerCase();
  if (!METODOS_VALIDOS.includes(metodoPagoFinal)) {
    return res.status(400).json({ message: 'Método de pago no válido.' });
  }

  // Unir líneas repetidas del mismo producto y validar datos
  const cantidades = new Map();
  for (const item of productos) {
    const idProd = Number(item.id_producto);
    const cantidad = Number(item.cantidad);
    if (
      !Number.isInteger(idProd) ||
      !Number.isInteger(cantidad) ||
      cantidad < 1 ||
      cantidad > 50
    ) {
      return res.status(400).json({ message: 'El carrito contiene datos no válidos.' });
    }
    cantidades.set(idProd, (cantidades.get(idProd) || 0) + cantidad);
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Precios y stock reales, con las filas bloqueadas hasta terminar
    const ids = [...cantidades.keys()];
    const [filas] = await connection.query(
      `SELECT id_producto, nombre, precio, stock
       FROM producto
       WHERE id_producto IN (?) AND activo = 1
       FOR UPDATE`,
      [ids]
    );

    if (filas.length !== ids.length) {
      throw new ErrorPedido(400, 'Uno o más productos ya no están disponibles.');
    }

    for (const f of filas) {
      const pedida = cantidades.get(Number(f.id_producto));
      if (Number(f.stock) < pedida) {
        const msg =
          Number(f.stock) <= 0
            ? `${f.nombre} está agotado.`
            : `Solo quedan ${f.stock} de ${f.nombre}.`;
        throw new ErrorPedido(409, msg);
      }
    }

    const lineas = filas.map((f) => ({
      id_producto: Number(f.id_producto),
      cantidad: cantidades.get(Number(f.id_producto)),
      precio_unitario: Number(f.precio)
    }));

    const total =
      Math.round(
        lineas.reduce((acc, l) => acc + l.precio_unitario * l.cantidad, 0) * 100
      ) / 100;

    const [resultPedido] = await connection.query(
      'INSERT INTO pedido (id_usuario, total, estado, fecha) VALUES (?, ?, "pendiente", NOW())',
      [id_usuario, total]
    );
    const id_pedido = resultPedido.insertId;

    await connection.query(
      'INSERT INTO pago (id_pedido, metodo_pago, fecha_pago) VALUES (?, ?, NOW())',
      [id_pedido, metodoPagoFinal]
    );

   for (const l of lineas) {
      const subtotal = Math.round(l.precio_unitario * l.cantidad * 100) / 100;
      await connection.query(
        'INSERT INTO detalle_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)',
        [id_pedido, l.id_producto, l.cantidad, l.precio_unitario, subtotal]
      );
      await connection.query(
        'UPDATE producto SET stock = stock - ? WHERE id_producto = ?',
        [l.cantidad, l.id_producto]
      );
    }

    await connection.commit();

    return res.status(201).json({
      message: '¡Pedido registrado con éxito!',
      id_pedido
    });
  } catch (error) {
    await connection.rollback();

    if (error instanceof ErrorPedido) {
      return res.status(error.status).json({ message: error.message });
    }

    console.error('Error en la transacción del pedido:', error);
    return res
      .status(500)
      .json({ message: 'Error interno del servidor al procesar el pedido.' });
  } finally {
    connection.release();
  }
};

// Funcion Obtener los pedidos del usuario
export const obtenerPedidosUsuario = async (req, res) => {
  const { id_usuario } = req.params;
    const esAdmin = String(req.usuario.rol).toLowerCase() === 'admin';
  if (!esAdmin && Number(id_usuario) !== Number(req.usuario.id_usuario)) {
    return res.status(403).json({ message: 'No puedes consultar los pedidos de otro usuario.' });
  }
  try {
    // Consultar los pedidos del usuario
    const [pedidos] = await pool.query(
      `SELECT 
         p.id_pedido,
         p.fecha,
         p.total,
         p.estado,
         COALESCE(pg.metodo_pago, 'efectivo') AS metodo_pago
       FROM pedido p
       LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
       WHERE p.id_usuario = ?
       ORDER BY p.fecha DESC, p.id_pedido DESC`,
      [id_usuario]
    );

    if (pedidos.length === 0) {
      return res.status(200).json([]);
    }

    // Buscar los productos de cada pedido
    const pedidosConDetalle = [];
    for (const pedido of pedidos) {
      const [detalles] = await pool.query(
        `SELECT d.cantidad, d.precio_unitario, p.nombre, p.imagen 
         FROM detalle_pedido d 
         JOIN producto p ON d.id_producto = p.id_producto 
         WHERE d.id_pedido = ?`,
        [pedido.id_pedido]
      );

      pedidosConDetalle.push({
        ...pedido,
        productos: detalles
      });
    }

    return res.status(200).json(pedidosConDetalle);
  } catch (error) {
    console.error('Error al obtener los pedidos:', error);
    return res.status(500).json({ message: 'Error interno al consultar los pedidos.' });
  }
};

// Obtener todos los pedidos para llevar un controlPedidos
export const obtenerPedidosCocina = async (req, res) => {
  try {
    const [pedidos] = await pool.query(
      'SELECT id_pedido, id_usuario, fecha, total, estado FROM pedido ORDER BY fecha DESC, id_pedido DESC'
    );

    if (pedidos.length === 0) {
      return res.status(200).json([]);
    }

    const pedidosConDetalle = [];
    for (const pedido of pedidos) {
      const [detalles] = await pool.query(
        `SELECT d.cantidad, d.precio_unitario, p.nombre, p.imagen
         FROM detalle_pedido d
         JOIN producto p ON d.id_producto = p.id_producto
         WHERE d.id_pedido = ?`,
        [pedido.id_pedido]
      );

      pedidosConDetalle.push({
        ...pedido,
        productos: detalles
      });
    }

    return res.status(200).json(pedidosConDetalle);
  } catch (error) {
    console.error('Error al obtener pedidos de cocina:', error);
    return res.status(500).json({ message: 'Error interno al obtener pedidos de cocina.' });
  }
};

// Actualizar el estado de un pedido 
export const actualizarEstadoPedido = async (req, res) => {
  const { id_pedido } = req.params;
  const { estado } = req.body;
  const estadosValidos = ['pendiente', 'preparando', 'entregado'];

  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ message: 'Estado de pedido no válido.' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE pedido SET estado = ? WHERE id_pedido = ?',
      [estado, id_pedido]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pedido no encontrado.' });
    }

    return res.status(200).json({
      message: 'Estado actualizado correctamente.',
      id_pedido: Number(id_pedido),
      estado
    });
  } catch (error) {
    console.error('Error al actualizar estado del pedido:', error);
    return res.status(500).json({ message: 'Error interno al actualizar el estado.' });
  }
};