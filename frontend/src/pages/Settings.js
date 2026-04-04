// src/pages/Settings.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authAPI, SUPPORTED_CURRENCIES } from '../services/api';

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('currency');

  useEffect(() => {
    setCurrency(user?.currency || 'USD');
  }, [user]);

  const filteredCurrencies = SUPPORTED_CURRENCIES.filter(curr =>
    curr.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    curr.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    curr.region.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCurrencyChange = async () => {
    if (currency === user?.currency) {
      setError('Please select a different currency');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await authAPI.updateCurrency(currency);
      await refreshUser();
      setSuccess('Currency updated successfully!');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update currency');
      setCurrency(user?.currency || 'USD');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all password fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    if (currentPassword === newPassword) {
      setError('New password must be different from current password');
      return;
    }

    setLoading(true);
    try {
      await authAPI.changePassword(currentPassword, newPassword);
      setSuccess('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>Account Settings</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>
          Manage your account preferences and security
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}
      {success && <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>✓ {success}</div>}

      <div className="grid-2" style={{ gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Tabs Navigation */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            gridColumn: 'span 2',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
            <button
              onClick={() => setActiveTab('currency')}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'currency' ? 'var(--accent)' : 'var(--text)',
                borderBottom: activeTab === 'currency' ? '2px solid var(--accent)' : 'none',
                cursor: 'pointer',
                fontWeight: activeTab === 'currency' ? 600 : 400,
                fontSize: '0.95rem',
              }}
            >
              💱 Currency
            </button>
            <button
              onClick={() => setActiveTab('password')}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'password' ? 'var(--accent)' : 'var(--text)',
                borderBottom: activeTab === 'password' ? '2px solid var(--accent)' : 'none',
                cursor: 'pointer',
                fontWeight: activeTab === 'password' ? 600 : 400,
                fontSize: '0.95rem',
              }}
            >
              🔒 Password
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              style={{
                padding: '0.75rem 1.5rem',
                border: 'none',
                background: 'transparent',
                color: activeTab === 'profile' ? 'var(--accent)' : 'var(--text)',
                borderBottom: activeTab === 'profile' ? '2px solid var(--accent)' : 'none',
                cursor: 'pointer',
                fontWeight: activeTab === 'profile' ? 600 : 400,
                fontSize: '0.95rem',
              }}
            >
              👤 Profile
            </button>
          </div>
        </div>
      </div>

      {/* Currency Tab */}
      {activeTab === 'currency' && (
        <div className="card fade-up">
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Currency Preference</h2>
          <div style={{ marginBottom: '1.5rem' }}>
            <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
              Select your preferred currency for displaying prices and balances. Your balance will always be in your chosen currency.
            </p>

            {/* Search Box */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                Search Currency
              </label>
              <input
                type="text"
                className="input"
                placeholder="Search by code, name, or region... (e.g., USD, Dollar, Africa)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={loading}
                style={{
                  padding: '0.75rem 1rem',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'var(--bg3)',
                  color: 'var(--text)',
                }}
              />
            </div>

            {/* Currency Grid */}
            <div style={{ marginBottom: '1.5rem', maxHeight: '400px', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
                {filteredCurrencies.map(curr => (
                  <div
                    key={curr.code}
                    onClick={() => setCurrency(curr.code)}
                    style={{
                      padding: '0.75rem',
                      border: currency === curr.code ? '2px solid var(--accent)' : '1px solid var(--border)',
                      borderRadius: 8,
                      background: currency === curr.code ? 'rgba(108,99,255,0.08)' : 'var(--bg3)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      textAlign: 'center',
                    }}
                    onMouseEnter={(e) => {
                      if (currency !== curr.code) {
                        e.currentTarget.style.borderColor = 'var(--accent)';
                        e.currentTarget.style.background = 'rgba(108,99,255,0.04)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (currency !== curr.code) {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.background = 'var(--bg3)';
                      }
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{curr.flag}</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{curr.code}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted)', marginTop: '0.25rem' }}>{curr.symbol}</div>
                  </div>
                ))}
              </div>
              {filteredCurrencies.length === 0 && (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>
                  No currencies found
                </div>
              )}
            </div>

            {/* Selected Currency Info */}
            <div
              style={{
                padding: '1rem',
                background: 'rgba(108,99,255,0.08)',
                border: '1px solid rgba(108,99,255,0.2)',
                borderRadius: 8,
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>Selected Currency</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {SUPPORTED_CURRENCIES.find(c => c.code === currency)?.flag} {currency} - {SUPPORTED_CURRENCIES.find(c => c.code === currency)?.name}
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={handleCurrencyChange}
              disabled={loading || currency === user?.currency}
              style={{ width: '100%' }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Updating…
                </>
              ) : (
                '✓ Save Currency'
              )}
            </button>
          </div>
        </div>
      )}

      {/* Password Tab */}
      {activeTab === 'password' && (
        <div className="card fade-up">
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Change Password</h2>
          <form onSubmit={handleChangePassword}>
            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                CURRENT PASSWORD
              </div>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={loading}
              />
            </label>

            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                NEW PASSWORD
              </div>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </label>

            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                CONFIRM NEW PASSWORD
              </div>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Updating…
                </>
              ) : (
                '🔒 Change Password'
              )}
            </button>
          </form>
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card fade-up">
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem' }}>Profile Information</h2>
          <div
            style={{
              padding: '1.5rem',
              background: 'var(--bg3)',
              borderRadius: 8,
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                EMAIL
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 500 }}>{user?.email}</div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                ACCOUNT BALANCE
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent)' }}>
                {parseFloat(user?.balance || 0).toFixed(2)} {user?.currency}
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                ACCOUNT STATUS
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'var(--accent)',
                  }}
                />
                <span style={{ fontWeight: 500 }}>Active</span>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                USER ROLE
              </div>
              <div style={{ fontWeight: 500, textTransform: 'capitalize' }}>
                {user?.role || 'user'}
              </div>
            </div>
          </div>

          <div style={{ padding: '1rem', background: 'rgba(108,99,255,0.08)', borderRadius: 8, fontSize: '0.9rem', color: 'var(--muted)' }}>
            <strong>ℹ Contact support</strong> to update your email address or other profile information.
          </div>
        </div>
      )}
    </div>
  );
}
