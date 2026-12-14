import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import PricingPage from './pages/PricingPage';
import BatchPage from './pages/BatchPage';
import AdminPage from './pages/AdminPage';
import ApiDocsPage from './pages/ApiDocsPage';
import PassportTool from './pages/tools/PassportTool';
import ProductTool from './pages/tools/ProductTool';
import ThumbnailTool from './pages/tools/ThumbnailTool';
import HeadshotTool from './pages/tools/HeadshotTool';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="bottom-right"
        theme="light"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            border: '1px solid #EDE6DA',
            color: '#191817',
            borderRadius: '16px',
            boxShadow: '0 14px 34px rgba(25, 24, 23, 0.1)',
          },
          classNames: {
            icon: 'text-[#FF5C28]',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/api-docs" element={<ApiDocsPage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/batch"
          element={
            <ProtectedRoute>
              <BatchPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/passport"
          element={
            <ProtectedRoute>
              <PassportTool />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/product"
          element={
            <ProtectedRoute>
              <ProductTool />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/thumbnail"
          element={
            <ProtectedRoute>
              <ThumbnailTool />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tools/headshot"
          element={
            <ProtectedRoute>
              <HeadshotTool />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
