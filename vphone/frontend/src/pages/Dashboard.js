// src/pages/Dashboard.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { numberAPI, paymentAPI, SUPPORTED_CURRENCIES } from '../services/api';

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card fade-up" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, right: 0, width: 80, height: 80,
        background: `radial-gradient(circle, ${accent || 'rgba(108,99,255,0.15)'} 0%, transparent 70%)`,
      }} />
      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div style={{ fontSize: '2rem', fontWeight: 700, margin: '0.3rem 0', fontFamily: 'JetBrains Mono' }}>{value}</div>
      {sub && <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      numberAPI.getOrders(1),
      paymentAPI.getTransactions(1),
      refreshUser(),
    ]).then(([o, t]) => {
      setOrders(o.data.orders.slice(0, 5));
      setTxns(t.data.transactions.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  const activeOrders = orders.filter(o => o.status === 'pending').length;
  const successTxns = txns.filter(t => t.status === 'success').length;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>
          Welcome back 👋
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>{user?.email}</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <span className="spinner spinner-lg" />
        </div>
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: '2rem' }}>
            <StatCard 
              label="Balance" 
              value={`${SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} ${parseFloat(user?.balance || 0).toFixed(2)}`} 
              sub={user?.currency || 'USD'} 
              accent="rgba(108,99,255,0.2)" 
            />
            <StatCard label="Active Numbers" value={activeOrders} sub="pending" accent="rgba(0,212,170,0.15)" />
            <StatCard label="Total Orders" value={orders.length} sub="all time" accent="rgba(255,209,102,0.15)" />
            <StatCard label="Deposits" value={successTxns} sub="confirmed" accent="rgba(255,107,107,0.12)" />
          </div>

          {/* Quick actions */}
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1.05rem' }}>Quick Actions</h2>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/deposit" className="btn btn-primary">⊕ Deposit Funds</Link>
              <Link to="/buy" className="btn btn-ghost">◈ Buy Number</Link>
              <Link to="/orders" className="btn btn-ghost">◷ View Orders</Link>
            </div>
          </div>

          <div className="grid-2">
            {/* Recent Orders */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ fontWeight: 600, fontSize: '1rem' }}>Recent Orders</h2>
                <Link to="/orders" style={{ color: 'var(--accent)', fontSize: '0.85rem', textDecoration: 'none' }}>View all →</Link>
              </div>
              {orders.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No orders yet. <Link to="/buy" style={{ color: 'var(--accent)' }}>Buy a number</Link></p>
              ) : orders.map(o => (
                <div key={o.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.7rem 0', borderBottom: '1px solid var(--border)',
                }}>
                  <div>
                    <div style={{ fontFamily: 'JetBrains Mono', fontSize: '0.9rem', fontWeight: 600 }}>{o.number || '—'}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{o.country} · {o.service}</div>
                  </div>
                  <span className={`badge badge-${o.status}`}>{o.status}</span>
                </div>
              ))}
            </div>

            {/* Recent Transactions */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2 style={{ fontWeight: 600, fontSize: '1rem' }}>Recent Deposits</h2>
                <Link to="/deposit" style={{ color: 'var(--accent)', fontSize: '0.85rem', textDecoration: 'none' }}>View all →</Link>
              </div>
              {txns.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No deposits yet. <Link to="/deposit" style={{ color: 'var(--accent)' }}>Deposit now</Link></p>
              ) : txns.map(t => (
                <div key={t.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.7rem 0', borderBottom: '1px solid var(--border)',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(t.amount).toLocaleString()}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', textTransform: 'capitalize' }}>{t.method}</div>
                  </div>
                  <span className={`badge badge-${t.status}`}>{t.status}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
