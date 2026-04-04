// src/pages/Home.js
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FaGlobeAmericas, FaBolt, FaWallet, FaLock, FaMobileAlt, FaRobot } from 'react-icons/fa';

const features = [
  { Icon: FaGlobeAmericas, title: 'Global Numbers', desc: 'Access virtual numbers from 150+ countries worldwide via 5sim network.' },
  { Icon: FaBolt, title: 'Instant Delivery', desc: 'Numbers are provisioned instantly. Receive SMS in seconds.' },
  { Icon: FaWallet, title: 'MoMo Payments', desc: 'Deposit with MTN or Orange Mobile Money via Fapshi & Monétbil.' },
  { Icon: FaLock, title: 'Secure & Private', desc: 'Your data is protected. No personal number required.' },
  { Icon: FaMobileAlt, title: '30+ Services', desc: 'WhatsApp, Telegram, Facebook, Instagram, Google and more.' },
  { Icon: FaRobot, title: 'Auto SMS Polling', desc: 'SMS are fetched automatically every few seconds. No manual refresh needed.' },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Nav */}
      <nav style={{ padding: '1.2rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg, #6c63ff, #9b59ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: '1rem' }}>V</div>
          <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>VPhone</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {user ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">Dashboard →</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '6rem 2rem 4rem', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 700, height: 400, background: 'radial-gradient(ellipse, rgba(108,99,255,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.25)', borderRadius: 20, fontSize: '0.82rem', color: 'var(--accent)', marginBottom: '1.5rem' }}>
          <span className="dot dot-green pulse" /> Powered by 5sim · Fapshi · Monétbil
        </div>
        <h1 style={{ fontSize: 'clamp(2.2rem, 6vw, 4rem)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1, maxWidth: 700, margin: '0 auto 1.5rem' }}>
          Virtual Phone Numbers<br />
          <span style={{ background: 'linear-gradient(135deg, #6c63ff, #ff6b9d)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>for every platform</span>
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--muted)', maxWidth: 500, margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
          Receive SMS verification codes from WhatsApp, Telegram, Google and 30+ services. Pay with MTN or Orange Mobile Money.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.8rem 2rem' }}>Create Free Account</Link>
          <Link to="/login" className="btn btn-ghost" style={{ fontSize: '1rem', padding: '0.8rem 2rem' }}>Sign In</Link>
        </div>
      </div>

      {/* Features */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem 2rem 6rem' }}>
        <div className="grid-3" style={{ gap: '1.2rem' }}>
          {features.map(f => {
            const { Icon, ...props } = f;
            return (
              <div key={props.title} className="card">
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem', color: 'var(--accent)' }}>
                  <Icon />
                </div>
                <h3 style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '1rem' }}>{props.title}</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>{props.desc}</p>
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <div style={{ textAlign: 'center', marginTop: '4rem', padding: '3rem', background: 'linear-gradient(135deg, rgba(108,99,255,0.1), rgba(155,89,255,0.08))', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 20 }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>Start in minutes</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>Register → Deposit → Buy Number → Receive SMS</p>
          <Link to="/register" className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.8rem 2.5rem' }}>Get Started Free →</Link>
        </div>
      </div>
    </div>
  );
}
