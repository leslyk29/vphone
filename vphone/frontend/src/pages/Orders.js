// src/pages/Orders.js
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { numberAPI, SUPPORTED_CURRENCIES } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const load = (p = 1) => {
    setLoading(true);
    numberAPI.getOrders(p)
      .then(r => { setOrders(r.data.orders); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(page); }, [page]);

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>Orders</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>All your virtual number purchases</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner spinner-lg" /></div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
          <h2 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>No orders yet</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>Purchase your first virtual number</p>
          <Link to="/buy" className="btn btn-primary">◈ Buy a Number</Link>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Country</th>
                  <th>Service</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td><span className="mono">{o.number || '—'}</span></td>
                    <td style={{ textTransform: 'uppercase', fontSize: '0.82rem', color: 'var(--muted)' }}>{o.country}</td>
                    <td style={{ textTransform: 'capitalize' }}>{o.service?.replace(/_/g, ' ')}</td>
                    <td><span className="mono">{SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(o.price).toFixed(2)}</span></td>
                    <td><span className={`badge badge-${o.status}`}>{o.status}</span></td>
                    <td style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/orders/${o.id}`} className="btn btn-ghost btn-sm">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '1.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
              <span style={{ padding: '0.4rem 0.9rem', color: 'var(--muted)', fontSize: '0.9rem' }}>Page {page} of {pages}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next →</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
