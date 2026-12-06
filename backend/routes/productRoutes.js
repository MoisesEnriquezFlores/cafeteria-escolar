import express from 'express';
import { obtenerProductos, obtenerProductoPorId, crearProducto } from '../controllers/productController.js';
import { verificarToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Rutas Públicas / Autenticadas para Alumnos
router.get('/', obtenerProductos);
router.get('/:id', obtenerProductoPorId);

// Rutas Protegidas
router.post('/', verificarToken, crearProducto);

export default router;