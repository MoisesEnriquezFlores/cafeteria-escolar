import express from 'express';
import {
  crearPedido,
  obtenerPedidosUsuario,
  obtenerPedidosCocina,
  actualizarEstadoPedido
} from '../controllers/orderController.js';
import { verificarToken, autorizarRol } from '../middleware/authMiddleware.js';

const router = express.Router();

// Cualquier usuario con sesión iniciada puede crear pedidos
router.post('/', verificarToken, crearPedido);

// El alumno consulta sus pedidos (el controlador verifica que sean suyos)
router.get('/user/:id_usuario', verificarToken, obtenerPedidosUsuario);

// Panel de cocina: solo Cocina y Admin
router.get('/cocina', verificarToken, autorizarRol('Cocina', 'Admin'), obtenerPedidosCocina);
router.put(
  '/:id_pedido/estado',
  verificarToken,
  autorizarRol('Cocina', 'Admin'),
  actualizarEstadoPedido
);

export default router;