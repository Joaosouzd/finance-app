import * as React from 'react';
import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { TransactionsPage } from './pages/TransactionsPage';
import { DeadlinesPage } from './pages/DeadlinesPage';
import { SettingsPage } from './pages/SettingsPage';
import { storage } from './utils/storage';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isDarkTheme, setIsDarkTheme] = useState(() => storage.getTheme() === 'dark');
  const [newTransactionRequest, setNewTransactionRequest] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkTheme);
    storage.setTheme(isDarkTheme ? 'dark' : 'light');
  }, [isDarkTheme]);

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
  };

  const handleCreateTransaction = () => {
    setCurrentPage('transactions');
    setNewTransactionRequest((request) => request + 1);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      case 'transactions':
        return <TransactionsPage onNavigate={handleNavigate} newTransactionRequest={newTransactionRequest} onNewTransactionRequestHandled={() => setNewTransactionRequest(0)} />;
      case 'deadlines':
        return <DeadlinesPage onNavigate={handleNavigate} />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} isDarkTheme={isDarkTheme} onThemeChange={setIsDarkTheme} />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate} onCreateTransaction={handleCreateTransaction}>
      {renderPage()}
    </Layout>
  );
}

export default App; 
