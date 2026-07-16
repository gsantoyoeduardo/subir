import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import Layout from '../components/Layout'
import LoginPage from '../pages/LoginPage'
import DashboardPage from '../pages/DashboardPage'
import SucursalesPage from '../pages/sucursales/SucursalesPage'
import AlmacenesPage from '../pages/almacenes/AlmacenesPage'
import UsuariosPage from '../pages/usuarios/UsuariosPage'
import RolesPage from '../pages/roles/RolesPage'
import PermisosPage from '../pages/permisos/PermisosPage'
import LayoutPage from '../pages/layout/LayoutPage'
import NodosPage from '../pages/layout/NodosPage'
import RutasPage from '../pages/layout/RutasPage'
import InventarioPage from '../pages/inventario/InventarioPage'
import PickingPage from '../pages/picking/PickingPage'
import TransferenciaPage from '../pages/transferencias/TransferenciaPage'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="sucursales" element={<SucursalesPage />} />
          <Route path="almacenes" element={<AlmacenesPage />} />
          <Route path="usuarios" element={<UsuariosPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="permisos" element={<PermisosPage />} />
          <Route path="layout" element={<LayoutPage />} />
          <Route path="nodos" element={<NodosPage />} />
          <Route path="rutas" element={<RutasPage />} />
          <Route path="inventario" element={<InventarioPage />} />
          <Route path="picking" element={<PickingPage />} />
          <Route path="transferencias" element={<TransferenciaPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
