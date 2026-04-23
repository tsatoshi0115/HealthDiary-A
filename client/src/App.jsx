import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import EntryForm from './components/EntryForm';
import History from './components/History';
import { User, LogOut, History as HistoryIcon, PlusCircle } from 'lucide-react';

const API_URL = import.meta.env.PROD ? '/api' : 'http://localhost:3001/api';

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('entry'); // 'entry' or 'history'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('hd_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('hd_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('hd_user');
  };

  if (loading) return null;

  if (!user) {
    return <Login onLogin={handleLogin} apiUrl={API_URL} />;
  }

  return (
    <div className="container" style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Wellness Diary</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>ID: {user.id}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className={`btn ${view === 'entry' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setView('entry')}
          >
            <PlusCircle size={18} /> 記録
          </button>
          <button 
            className={`btn ${view === 'history' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setView('history')}
          >
            <HistoryIcon size={18} /> 履歴
          </button>
          <button className="btn btn-secondary btn-icon" onClick={handleLogout} title="ログアウト">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="animate-fade-in">
        {view === 'entry' ? (
          <EntryForm user={user} apiUrl={API_URL} onComplete={() => setView('history')} />
        ) : (
          <History user={user} apiUrl={API_URL} />
        )}
      </main>
    </div>
  );
}

export default App;
