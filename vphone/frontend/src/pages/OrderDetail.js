// src/pages/OrderDetail.js
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { numberAPI, SUPPORTED_CURRENCIES } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function OrderDetail() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const load = () => numberAPI.checkSMS(id).then(r => setOrder(r.data)).catch(() => {});

  useEffect(() => {
    numberAPI.getOrder(id).then(r => setOrder(r.data)).finally(() => setLoading(false));
    // Poll every 8 seconds
    pollRef.current = setInterval(load, 8000);
    return () => clearInterval(pollRef.current);
  }, [id]);

  // Stop polling when terminal state reached
  useEffect(() => {
    if (order && ['received', 'finished', 'canceled', 'timeout'].includes(order.status)) {
      clearInterval(pollRef.current);
    }
  }, [order?.status]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order? Balance will be refunded.')) return;
    setCanceling(true); setError('');
    try {
      await numberAPI.cancelOrder(id);
      navigate('/orders');
    } catch (err) {
      setError(err.response?.data?.error || 'Cancel failed');
    } finally {
      setCanceling(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner spinner-lg" /></div>;
  if (!order) return <div className="alert alert-error">Order not found</div>;

  const isPending = order.status === 'pending';
  const timeLeft = order.expiresAt ? Math.max(0, Math.floor((new Date(order.expiresAt) - Date.now()) / 1000)) : 0;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <button onClick={() => navigate('/orders')} className="btn btn-ghost btn-sm">← Back</button>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>Order Details</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>#{id}</p>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠ {error}</div>}

      {/* Number card */}
      <div className="card fade-up" style={{ marginBottom: '1.5rem', textAlign: 'center', padding: '2rem' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
          Your Virtual Number
        </div>
        <div style={{ fontSize: '2.5rem', fontWeight: 700, fontFamily: 'JetBrains Mono', letterSpacing: '0.05em', color: 'var(--accent)' }}>
          {order.number}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <span className={`badge badge-${order.status}`}>{order.status}</span>
          <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            {order.country?.toUpperCase()} · {order.service?.replace(/_/g, ' ')}
          </span>
          <span className="mono" style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            {SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(order.price).toFixed(2)}
          </span>
        </div>

        {isPending && timeLeft > 0 && (
          <div style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', background: 'rgba(255,209,102,0.1)', border: '1px solid rgba(255,209,102,0.2)', borderRadius: 10, display: 'inline-block' }}>
            <span style={{ color: 'var(--yellow)', fontSize: '0.9rem', fontFamily: 'JetBrains Mono' }}>
              ⏱ Expires in {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </span>
          </div>
        )}

        {isPending && (
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <button onClick={load} className="btn btn-ghost btn-sm">↺ Refresh SMS</button>
            <button onClick={handleCancel} className="btn btn-danger btn-sm" disabled={canceling}>
              {canceling ? 'Canceling…' : '✕ Cancel & Refund'}
            </button>
          </div>
        )}

        {isPending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginTop: '1rem' }}>
            <span className="dot dot-green pulse" />
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Waiting for SMS…</span>
          </div>
        )}
      </div>

      {/* SMS Messages */}
      <div className="card fade-up">
        <h2 style={{ fontWeight: 600, marginBottom: '1.5rem', fontSize: '1rem' }}>
          SMS Messages ({order.SMSMessages?.length || 0})
        </h2>
        {!order.SMSMessages?.length ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📬</div>
            <p>No messages received yet</p>
            {isPending && <p style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>Use this number in the target app and wait for the SMS…</p>}
          </div>
        ) : order.SMSMessages.map(sms => (
          <div key={sms.id} className="card" style={{ marginBottom: '1rem', background: 'var(--bg3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>From: {sms.sender}</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{new Date(sms.receivedAt || sms.createdAt).toLocaleString()}</span>
            </div>
            <div style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{sms.message}</div>
            {sms.code && (
              <div style={{ marginTop: '0.75rem', padding: '0.5rem 1rem', background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 8, display: 'inline-block' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Code: </span>
                <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: 'var(--accent)', fontSize: '1.1rem', letterSpacing: '0.1em' }}>{sms.code}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
