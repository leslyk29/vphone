// src/components/Layout.js
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { SUPPORTED_CURRENCIES } from '../services/api';

const navItems = [
  { path: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { path: '/deposit', icon: '⊕', label: 'Deposit' },
  { path: '/buy', icon: '◈', label: 'Buy Number' },
  { path: '/orders', icon: '◷', label: 'Orders' },
  { path: '/inbox', icon: '◉', label: 'SMS Inbox' },
];

const adminItems = [
  { path: '/admin', icon: '⬟', label: 'Admin Panel' },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const items = [...navItems, ...(user?.role === 'admin' ? adminItems : [])];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40 }}
        />
      )}

      {/* Sidebar */}
      <aside style={{
        width: 240,
        background: 'var(--bg2)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, bottom: 0, left: 0,
        zIndex: 50,
        transform: sidebarOpen ? 'translateX(0)' : undefined,
        transition: 'transform 0.3s',
      }} className="sidebar">
        {/* Logo */}
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, var(--accent), #9b59ff)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.1rem', fontWeight: 700, color: '#fff'
            }}>V</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '-0.02em' }}>VPhone</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Virtual Numbers</div>
            </div>
          </div>
        </div>

        {/* Balance pill */}
        <div style={{ padding: '1rem 1.2rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(155,89,255,0.1))',
            border: '1px solid rgba(108,99,255,0.2)',
            borderRadius: 10, padding: '0.75rem 1rem',
          }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Balance</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--accent)', marginTop: '0.2rem', fontFamily: 'JetBrains Mono' }}>
              {SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(user?.balance || 0).toFixed(2)}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: '0.3rem' }}>{user?.currency || 'USD'}</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '0.5rem 0.8rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
          {items.map(item => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.65rem 0.9rem', borderRadius: 10,
                  textDecoration: 'none',
                  fontWeight: active ? 600 : 500,
                  fontSize: '0.9rem',
                  color: active ? 'var(--accent)' : 'var(--text)',
                  background: active ? 'rgba(108,99,255,0.12)' : 'transparent',
                  transition: 'all 0.2s',
                }}
              >
                <span style={{ fontSize: '1rem', opacity: active ? 1 : 0.6 }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.email}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{user?.role}</div>
            </div>
            <button onClick={toggle} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', color: 'var(--text)', fontSize: '0.9rem' }}>
              {dark ? '☀' : '☽'}
            </button>
          </div>
          <Link
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: '0.65rem 0.9rem', borderRadius: 10,
              textDecoration: 'none',
              fontWeight: location.pathname === '/settings' ? 600 : 500,
              fontSize: '0.9rem',
              color: location.pathname === '/settings' ? 'var(--accent)' : 'var(--text)',
              background: location.pathname === '/settings' ? 'rgba(108,99,255,0.12)' : 'transparent',
              transition: 'all 0.2s',
            }}
          >
            <span style={{ fontSize: '1rem' }}>⚙</span>
            Settings
          </Link>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm btn-full">Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <div style={{ marginLeft: 240, flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }} className="main-content">
        {/* Mobile topbar */}
        <header style={{
          display: 'none', alignItems: 'center', justifyContent: 'space-between',
          padding: '1rem 1.2rem', borderBottom: '1px solid var(--border)',
          background: 'var(--bg2)', position: 'sticky', top: 0, zIndex: 30,
        }} className="mobile-header">
          <button onClick={() => setSidebarOpen(true)} style={{ background: 'none', border: 'none', color: 'var(--text)', fontSize: '1.4rem', cursor: 'pointer' }}>☰</button>
          <span style={{ fontWeight: 700 }}>VPhone</span>
          <button onClick={() => toggle()} style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer' }}>{dark ? '☀' : '☽'}</button>
        </header>

        <main style={{ flex: 1, padding: '2rem', maxWidth: 1200, width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .sidebar { transform: translateX(-100%); }
          .sidebar.open { transform: translateX(0) !important; }
          .main-content { margin-left: 0 !important; }
          .mobile-header { display: flex !important; }
          main { padding: 1.2rem !important; }
        }
      `}</style>
    </div>
  );
}
