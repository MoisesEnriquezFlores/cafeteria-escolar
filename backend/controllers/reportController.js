import db from '../config/db.js';

const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const aTexto = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const obtenerReporteVentas = async (req, res) => {
  let { desde, hasta } = req.query;

  // 30 días
  const hoy = new Date();
  if (!hasta) hasta = aTexto(hoy);
  if (!desde) {
    const inicio = new Date(hoy);
    inicio.setDate(inicio.getDate() - 29);
    desde = aTexto(inicio);
  }

  if (!FECHA_REGEX.test(desde) || !FECHA_REGEX.test(hasta)) {
    return res.status(400).json({ message: 'Las fechas deben tener el formato AAAA-MM-DD.' });
  }
  if (desde > hasta) {
    return res.status(400).json({ message: 'La fecha inicial no puede ser mayor que la final.' });
  }

  // Solo pedidos entregados dentro del rango 
  const filtro = `p.estado = 'entregado'
                  AND p.fecha >= ?
                  AND p.fecha < DATE_ADD(?, INTERVAL 1 DAY)`;
  const params = [desde, hasta];

  try {
    const [[resumenRows], [porDia], [porMetodo], [topProductos]] = await Promise.all([
      db.query(
        `SELECT COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS total
         FROM pedido p
         WHERE ${filtro}`,
        params
      ),
      db.query(
        `SELECT DATE_FORMAT(p.fecha, '%Y-%m-%d') AS dia,
                COUNT(*) AS pedidos,
                SUM(p.total) AS total
         FROM pedido p
         WHERE ${filtro}
         GROUP BY dia
         ORDER BY dia ASC`,
        params
      ),
      db.query(
        `SELECT COALESCE(pg.metodo_pago, 'efectivo') AS metodo,
                COUNT(*) AS pedidos,
                SUM(p.total) AS total
         FROM pedido p
         LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
         WHERE ${filtro}
         GROUP BY metodo
         ORDER BY total DESC`,
        params
      ),
      db.query(
        `SELECT pr.id_producto, pr.nombre,
                SUM(d.cantidad) AS unidades,
                SUM(d.cantidad * d.precio_unitario) AS ingresos
         FROM detalle_pedido d
         JOIN pedido p ON d.id_pedido = p.id_pedido
         JOIN producto pr ON d.id_producto = pr.id_producto
         WHERE ${filtro}
         GROUP BY pr.id_producto, pr.nombre
         ORDER BY unidades DESC, ingresos DESC
         LIMIT 10`,
        params
      )
    ]);

    const total = Number(resumenRows[0].total);
    const pedidos = Number(resumenRows[0].pedidos);

    res.json({
      rango: { desde, hasta },
      resumen: {
        total,
        pedidos,
        ticket_promedio: pedidos > 0 ? total / pedidos : 0
      },
      por_dia: porDia.map((r) => ({
        dia: r.dia,
        pedidos: Number(r.pedidos),
        total: Number(r.total)
      })),
      por_metodo: porMetodo.map((r) => ({
        metodo: r.metodo,
        pedidos: Number(r.pedidos),
        total: Number(r.total)
      })),
      top_productos: topProductos.map((r) => ({
        id_producto: r.id_producto,
        nombre: r.nombre,
        unidades: Number(r.unidades),
        ingresos: Number(r.ingresos)
      }))
    });
  } catch (error) {
    console.error('Error al generar el reporte de ventas:', error);
    res.status(500).json({ message: 'Error al generar el reporte de ventas.' });
  }
};