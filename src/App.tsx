import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GlobalProvider } from './context/GlobalContext';
import { ThemeProvider } from './hooks/useTheme';
import LandingPage from './LandingPage';
import { LoginPage, RegisterPage } from './AuthPages';
import Dashboard from './Dashboard';
import ContactsPage from './ContactsPage';
import AlertsPage from './AlertsPage';
import SettingsPage from './SettingsPage';
import LocationTracking from './LocationTracking';
import AnalyticsPage from './AnalyticsPage';
import DeviceStatusPage from './DeviceStatusPage';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import { motion, AnimatePresence } from 'motion/react';
import './i18n';

import BluetoothScanPage from './BluetoothScanPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  console.log("ProtectedRoute: isAuthenticated =", isAuthenticated);

  if (!isAuthenticated) {
    console.log("ProtectedRoute: Not authenticated, redirecting to login");
    return <Navigate to="/login" />;
  }

  console.log("ProtectedRoute: Authenticated, rendering dashboard");
  return (
    <div className="flex h-screen overflow-hidden bg-primary-bg transition-smooth">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar onMenuToggle={() => setIsSidebarOpen(true)} />
        <main className="flex-1 overflow-hidden">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <GlobalProvider>
          <Router>
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              
              <Route path="/bluetooth-scan" element={
                <ProtectedRoute>
                  <BluetoothScanPage />
                </ProtectedRoute>
              } />

              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              
              <Route path="/location" element={
                <ProtectedRoute>
                  <LocationTracking />
                </ProtectedRoute>
              } />
              
              <Route path="/contacts" element={
                <ProtectedRoute>
                  <ContactsPage />
                </ProtectedRoute>
              } />
              
              <Route path="/alerts" element={
                <ProtectedRoute>
                  <AlertsPage />
                </ProtectedRoute>
              } />

              <Route path="/analytics" element={
                <ProtectedRoute>
                  <AnalyticsPage />
                </ProtectedRoute>
              } />

              <Route path="/device" element={
                <ProtectedRoute>
                  <DeviceStatusPage />
                </ProtectedRoute>
              } />
              
              <Route path="/settings" element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              } />

            </Routes>
          </AnimatePresence>
          </Router>
        </GlobalProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
