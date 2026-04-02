// src/pages/ForgotPassword.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email'); // 'email' or 'password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSuccess('Email verified! Proceed to reset your password.');
      setTimeout(() => setStep('password'), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Email not found');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await authAPI.changePasswordForgot(email, password);
      setSuccess('Password reset successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '4rem auto', padding: '0 1rem' }}>
      <div className="card fade-up">
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          {step === 'email' ? 'Forgot Password?' : 'Reset Password'}
        </h1>
        <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>
          {step === 'email'
            ? 'Enter your email to verify your account'
            : 'Enter your new password'}
        </p>

        {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>✓ {success}</div>}

        {step === 'email' ? (
          <form onSubmit={handleVerifyEmail}>
            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                EMAIL
              </div>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', marginBottom: '1rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Verifying…
                </>
              ) : (
                '→ Verify Email'
              )}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate('/login')}
              disabled={loading}
              style={{ width: '100%' }}
            >
              Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                NEW PASSWORD
              </div>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </label>

            <label style={{ display: 'block', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--muted)' }}>
                CONFIRM PASSWORD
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
              style={{ width: '100%', marginBottom: '1rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" /> Resetting…
                </>
              ) : (
                '→ Reset Password'
              )}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setStep('email');
                setEmail('');
                setPassword('');
                setConfirmPassword('');
                setError('');
                setSuccess('');
              }}
              disabled={loading}
              style={{ width: '100%' }}
            >
              Back to Email
            </button>
          </form>
        )}
      </div>

      <div style={{ marginTop: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.9rem' }}>
        <>
          Remember your password?{' '}
          <a href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
            Sign In
          </a>
        </>
      </div>
    </div>
  );
}
