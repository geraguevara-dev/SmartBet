import React from 'react';
import { StoreProvider, useStore } from './store/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navigation } from './components/Navigation';
import { ToastContainer } from './components/Toast';
import { Onboarding } from './pages/Onboarding';
import { PinLock } from './pages/PinLock';
import { Dashboard } from './pages/Dashboard';
import { Calculator } from './pages/Calculator';
import { Ledger } from './pages/Ledger';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

function AppContent() {
  const { state } = useStore();
  const { settings, activeTab, isAuthenticated, isLoading } = state;

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/20 animate-pulse flex items-center justify-center">
            <span className="text-2xl">🎯</span>
          </div>
          <p className="text-slate-400">Loading SmartBet...</p>
        </div>
      </div>
    );
  }

  // Onboarding for new users
  if (!settings.onboardingCompleted) {
    return <Onboarding />;
  }

  // PIN lock screen
  if (settings.profile.pin && !isAuthenticated) {
    return <PinLock />;
  }

  // Main app content
  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'calculator':
        return <Calculator />;
      case 'ledger':
        return <Ledger />;
      case 'analytics':
        return <Analytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Toast Notifications */}
      <ToastContainer />

      {/* Main Content */}
      <main className="max-w-lg mx-auto px-4 pt-4 pb-20">
        {renderActiveTab()}
      </main>

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppContent />
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
