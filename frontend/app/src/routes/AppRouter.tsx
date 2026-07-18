import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import Layout from '../components/Layout'
import LoginPage from '../pages/LoginPage'
import DashboardPage from '../pages/DashboardPage'
import UsuariosPage from '../pages/usuarios/UsuariosPage'
import InfraestructuraPage from '../pages/infraestructura/InfraestructuraPage'
import InventarioPage from '../pages/inventario/InventarioPage'
import PickingPage from '../pages/picking/PickingPage'
import TransferenciaPage from '../pages/transferencias/TransferenciaPage'
import ReportesPage from '../pages/reportes/ReportesPage'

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
          <Route path="infraestructura" element={<InfraestructuraPage />} />
          <Route path="usuarios" element={<UsuariosPage />} />
          <Route path="inventario" element={<InventarioPage />} />
          <Route path="picking" element={<PickingPage />} />
          <Route path="transferencias" element={<TransferenciaPage />} />
          <Route path="reportes" element={<ReportesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
