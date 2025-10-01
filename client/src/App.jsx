import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './shared/hooks/AuthContext';
import { ProtectedRoute } from './shared/ui';
import { Login, Register } from './features/auth';
import { Dashboard, Channel, BusinessDashboard } from './features/dashboard';
import SectionDetails from './features/dashboard/SectionDetails';

// Financial System Components
import { 
  FinancialDashboard, 
  MemberManagement, 
  TransactionManagement, 
  Reports 
} from './features/financial';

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