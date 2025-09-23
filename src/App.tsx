import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ServicesPage from './pages/ServicesPage';
import NewsPage from './pages/NewsPage';
import NewsDetailPage from './pages/NewsDetailPage';
import ContactPage from './pages/ContactPage';
import AppointmentPage from './pages/AppointmentPage';
import CursosPage from './pages/CursosPage';
import EventsPage from './pages/EventsPage';
import LoginPage from './pages/auth/LoginPage';
import EmailLinkLoginPage from './pages/auth/EmailLinkLoginPage';
import CompleteLoginPage from './pages/auth/CompleteLoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import CreateAdminPage from './pages/admin/CreateAdminPage';
import PatientDashboard from './pages/patient/PatientDashboard';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
<<<<<<< HEAD
import TestUploadPage from './pages/TestUploadPage';
=======
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
import NotFoundPage from './pages/NotFoundPage';
import AuthGuard from './components/auth/AuthGuard';
import { AuthProvider } from './context/AuthContext';
import NewFinancialDashboard from './pages/admin/NewFinancialDashboard';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Public Routes */}
          <Route index element={<HomePage />} />
          <Route path="sobre" element={<AboutPage />} />
          <Route path="servicos" element={<ServicesPage />} />
          <Route path="noticias" element={<NewsPage />} />
          <Route path="noticias/:id" element={<NewsDetailPage />} />
          <Route path="contato" element={<ContactPage />} />
          <Route path="agendar" element={<AppointmentPage />} />
          <Route path="cursos" element={<CursosPage />} />
          <Route path="eventos" element={<EventsPage />} />
          <Route path="create-admin" element={<CreateAdminPage />} />
<<<<<<< HEAD
          <Route path="test-upload" element={<TestUploadPage />} />
=======
>>>>>>> 78271026 (chore: update com aba pacientes redesenhadat)
          <Route path="/admin/financial-new" element={<NewFinancialDashboard />} />
          
          {/* Auth Routes */}
          <Route
            path="login"
            element={
              <AuthGuard requireAuth={false}>
                <LoginPage />
              </AuthGuard>
            }
          />
          <Route
            path="login/email"
            element={
              <AuthGuard requireAuth={false}>
                <EmailLinkLoginPage />
              </AuthGuard>
            }
          />
          <Route
            path="login/complete"
            element={
              <AuthGuard requireAuth={false}>
                <CompleteLoginPage />
              </AuthGuard>
            }
          />
          <Route
            path="recuperar-senha"
            element={
              <AuthGuard requireAuth={false}>
                <ForgotPasswordPage />
              </AuthGuard>
            }
          />
          <Route
            path="redefinir-senha"
            element={
              <AuthGuard requireAuth={false}>
                <ResetPasswordPage />
              </AuthGuard>
            }
          />
          
          {/* Protected Routes */}
          <Route
            path="paciente/*"
            element={
              <AuthGuard allowedRoles={['patient']}>
                <PatientDashboard />
              </AuthGuard>
            }
          />
          
          <Route
            path="medico/*"
            element={
              <AuthGuard allowedRoles={['doctor']}>
                <DoctorDashboard />
              </AuthGuard>
            }
          />
                    
          <Route
            path="admin/*"
            element={
              <AuthGuard allowedRoles={['admin']}>
                <AdminDashboard />
              </AuthGuard>
            }
          />
          
          
          {/* 404 Page */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;