import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Channel from './pages/Channel';
import SectionDetails from './pages/SectionDetailsFixed';
import BusinessDashboard from './pages/BusinessDashboard';

// Financial System Components
import FinancialDashboard from './pages/financial/FinancialDashboard';
import MemberManagement from './pages/financial/MemberManagement';
import TransactionManagement from './pages/financial/TransactionManagement';
import Reports from './pages/financial/Reports';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App bg-gray-50 min-h-screen">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId" element={
              <ProtectedRoute>
                <Channel />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId/section/:sectionId" element={
              <ProtectedRoute>
                <SectionDetails />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId/analytics" element={
              <ProtectedRoute>
                <BusinessDashboard />
              </ProtectedRoute>
            } />
            
            {/* Financial System Routes */}
            <Route path="/channel/:channelId/financial" element={
              <ProtectedRoute>
                <FinancialDashboard />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId/financial/members" element={
              <ProtectedRoute>
                <MemberManagement />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId/financial/transactions" element={
              <ProtectedRoute>
                <TransactionManagement />
              </ProtectedRoute>
            } />
            <Route path="/channel/:channelId/financial/reports" element={
              <ProtectedRoute>
                <Reports />
              </ProtectedRoute>
            } />
            
            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
          
          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                theme: {
                  primary: '#4aed88',
                },
              },
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;