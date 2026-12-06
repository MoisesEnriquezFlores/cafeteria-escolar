import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Registro from './pages/Registro';
import AdminPanel from './pages/AdminPanel';
import Menu from './pages/menu';
import MisPedidos from './pages/MisPedidos';
import ControlPedidos from './pages/ControlPedidos';
import RutaProtegida from './components/RutaProtegida';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        
      <Route
         path="/Admin"
         element={
           <RutaProtegida rolesPermitidos={['Admin']}>
             <AdminPanel />
          </RutaProtegida>
        }
      />
      
        <Route
          path="/"
          element={
            <RutaProtegida rolesPermitidos={['Alumno', 'Cocina', 'Admin']}>
              <Menu />
            </RutaProtegida>
          }
        />

        <Route
          path="/MisPedidos"
          element={
            <RutaProtegida rolesPermitidos={['Alumno', 'Cocina', 'Admin']}>
              <MisPedidos />
            </RutaProtegida>
          }
        />

        <Route
          path="/Control"
          element={
            <RutaProtegida rolesPermitidos={['Cocina', 'Admin']}>
              <ControlPedidos />
            </RutaProtegida>
          }
        />

        {/* Cualquier ruta desconocida redirige a /login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;