// src/pages/Inbox.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { numberAPI } from '../services/api';

export default function Inbox() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load all orders with SMS
    numberAPI.getOrders(1).then(r => {
      setOrders(r.data.orders.filter(o => o.SMSMessages?.length > 0));
    }).finally(() => setLoading(false));
  }, []);

  const allSMS = orders.flatMap(o =>
    (o.SMSMessages || []).map(sms => ({ ...sms, order: o }))
  ).sort((a, b) => new Date(b.receivedAt || b.createdAt) - new Date(a.receivedAt || a.createdAt));

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>SMS Inbox</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>All received messages across your numbers</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner spinner-lg" /></div>
      ) : allSMS.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
          <h2 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>No messages yet</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>Messages will appear here once received</p>
          <Link to="/buy" className="btn btn-primary">◈ Buy a Number</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {allSMS.map(sms => (
            <div key={sms.id} className="card fade-up" style={{ display: 'flex', gap: '1rem' }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                background: 'linear-gradient(135deg, var(--accent), #9b59ff)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.2rem',
              }}>💬</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.5rem' }}>
                  <div>
                    <span className="mono" style={{ fontSize: '0.9rem', fontWeight: 600 }}>{sms.order.number}</span>
                    <span style={{ color: 'var(--muted)', fontSize: '0.82rem', marginLeft: '0.75rem' }}>From: {sms.sender}</span>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)', flexShrink: 0 }}>
                    {new Date(sms.receivedAt || sms.createdAt).toLocaleString()}
                  </span>
                </div>
                <p style={{ fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--text)', wordBreak: 'break-word' }}>{sms.message}</p>
                {sms.code && (
                  <div style={{ marginTop: '0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.9rem', background: 'rgba(108,99,255,0.1)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 8 }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Code:</span>
                    <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.1em' }}>{sms.code}</span>
                  </div>
                )}
                <div style={{ marginTop: '0.6rem' }}>
                  <Link to={`/orders/${sms.order.id}`} style={{ fontSize: '0.82rem', color: 'var(--accent)', textDecoration: 'none' }}>
                    View order →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
