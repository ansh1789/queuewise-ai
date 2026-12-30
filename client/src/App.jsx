import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Public Pages
import LandingPage from './pages/LandingPage';
import ServicesPage from './pages/ServicesPage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookAppointmentPage from './pages/customer/BookAppointmentPage';
import AppointmentConfirmationPage from './pages/customer/AppointmentConfirmationPage';
import MyAppointmentsPage from './pages/customer/MyAppointmentsPage';
import LiveQueuePage from './pages/customer/LiveQueuePage';
import AIAssistantPage from './pages/customer/AIAssistantPage';

// Staff Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import StaffQueuePage from './pages/staff/StaffQueuePage';
import StaffServingPage from './pages/staff/StaffServingPage';
import StaffAppointmentsPage from './pages/staff/StaffAppointmentsPage';
import StaffServicesPage from './pages/staff/StaffServicesPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminServicesPage from './pages/admin/AdminServicesPage';
import AdminStaffPage from './pages/admin/AdminStaffPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage';
import AdminQueuesPage from './pages/admin/AdminQueuesPage';

// Shared Authenticated Pages
import NotificationsPage from './pages/common/NotificationsPage';
import ProfilePage from './pages/common/ProfilePage';

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <SocketProvider>
        <NotificationProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '12px',
                fontSize: '13px',
                fontWeight: 500,
                boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
              },
            }}
          />
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerDashboard /></ProtectedRoute>} />
            <Route path="/book" element={<ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}><BookAppointmentPage /></ProtectedRoute>} />
            <Route path="/appointments/:id/confirmation" element={<ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}><AppointmentConfirmationPage /></ProtectedRoute>} />
            <Route path="/my-appointments" element={<ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}><MyAppointmentsPage /></ProtectedRoute>} />
            <Route path="/live-queue" element={<ProtectedRoute><LiveQueuePage /></ProtectedRoute>} />
            <Route path="/ai-assistant" element={<ProtectedRoute><AIAssistantPage /></ProtectedRoute>} />

            {/* Staff */}
            <Route path="/staff" element={<ProtectedRoute allowedRoles={['STAFF']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/queue" element={<ProtectedRoute allowedRoles={['STAFF']}><StaffQueuePage /></ProtectedRoute>} />
            <Route path="/staff/serving" element={<ProtectedRoute allowedRoles={['STAFF']}><StaffServingPage /></ProtectedRoute>} />
            <Route path="/staff/appointments" element={<ProtectedRoute allowedRoles={['STAFF']}><StaffAppointmentsPage /></ProtectedRoute>} />
            <Route path="/staff/services" element={<ProtectedRoute allowedRoles={['STAFF']}><StaffServicesPage /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAnalyticsPage /></ProtectedRoute>} />
            <Route path="/admin/queues" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminQueuesPage /></ProtectedRoute>} />
            <Route path="/admin/services" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminServicesPage /></ProtectedRoute>} />
            <Route path="/admin/appointments" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAppointmentsPage /></ProtectedRoute>} />
            <Route path="/admin/staff" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminStaffPage /></ProtectedRoute>} />
            <Route path="/admin/customers" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminCustomersPage /></ProtectedRoute>} />

            {/* Shared */}
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
