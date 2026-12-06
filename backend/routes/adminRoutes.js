import { Router } from 'express';
import { verificarToken, autorizarRol } from '../middleware/authMiddleware.js';
import {
  obtenerCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
  obtenerProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerRoles,
  crearRol,
  actualizarRol,
  eliminarRol,
  obtenerUsuariosAdmin,
  crearUsuarioAdmin,
  actualizarUsuarioAdmin,
  eliminarUsuarioAdmin
} from '../controllers/adminController.js';

import { obtenerReporteVentas } from '../controllers/reportController.js';

const router = Router();

router.use(verificarToken, autorizarRol('Admin'));

// Categorías
router.get('/categories', obtenerCategorias);
router.post('/categories', crearCategoria);
router.put('/categories/:id', actualizarCategoria);
router.delete('/categories/:id', eliminarCategoria);

// Productos
router.get('/products', obtenerProductosAdmin);
router.post('/products', crearProducto);
router.put('/products/:id', actualizarProducto);
router.delete('/products/:id', eliminarProducto);

// Roles
router.get('/roles', obtenerRoles);
router.post('/roles', crearRol);
router.put('/roles/:id', actualizarRol);
router.delete('/roles/:id', eliminarRol);

// Usuarios
router.get('/users', obtenerUsuariosAdmin);
router.post('/users', crearUsuarioAdmin);
router.put('/users/:id', actualizarUsuarioAdmin);
router.delete('/users/:id', eliminarUsuarioAdmin);

// Reportes
router.get('/reports/sales', obtenerReporteVentas);

export default router;