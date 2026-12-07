import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import TemplateDetail from './pages/TemplateDetail';
import AllTemplatesPage from './pages/AllTemplatesPage';
import PluginsPage from './pages/PluginsPage';
import UiKitsPage from './pages/UiKitsPage';
import HelpPage from './pages/HelpPage';
import Dashboard from './pages/Dashboard';
import LivePreviewModal from './components/LivePreviewModal';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';
import CheckoutModal from './components/CheckoutModal';
import NotificationToast from './components/NotificationToast';
import ErrorBoundary from './components/ErrorBoundary';
import AiAssistantChatbot from './components/AiAssistantChatbot';

// Scroll to top on route change
function ScrollRestoration() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
      <ScrollRestoration />
      <div className="min-h-screen flex flex-col justify-between bg-gray-50 dark:bg-navy-950 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-200">
        <Navbar />

        <div className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/template/:id" element={<TemplateDetail />} />
            <Route path="/plugins" element={<PluginsPage />} />
            <Route path="/ui-kits" element={<UiKitsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/templates" element={<AllTemplatesPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            {/* Redirect any legacy blog links to templates */}
            <Route path="/blog" element={<Navigate to="/templates" replace />} />
            <Route path="/blog/*" element={<Navigate to="/templates" replace />} />
          </Routes>
        </div>

        <Footer />

        {/* Global Drawers & Modals */}
        <LivePreviewModal />
        <CartDrawer />
        <AuthModal />
        <CheckoutModal />
        <NotificationToast />
        <AiAssistantChatbot />
      </div>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
