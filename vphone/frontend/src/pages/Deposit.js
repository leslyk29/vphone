// src/pages/Deposit.js
import React, { useState, useEffect } from 'react';
import { paymentAPI, SUPPORTED_CURRENCIES } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { FaMobileAlt, FaCreditCard } from 'react-icons/fa';

const AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000];

export default function Deposit() {
  const { user, refreshUser } = useAuth();
  const [method, setMethod] = useState('fapshi');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [txnLoading, setTxnLoading] = useState(true);

  useEffect(() => {
    paymentAPI.getTransactions().then(r => setTransactions(r.data.transactions)).finally(() => setTxnLoading(false));
    refreshUser();
  }, []);

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) < 100) return setError(`Minimum deposit is 100 ${user?.currency || 'USD'}`);
    setLoading(true); setError(''); setSuccess('');
    try {
      if (method === 'fapshi') {
        const { data } = await paymentAPI.fapshiInitiate(parseFloat(amount));
        window.open(data.paymentLink, '_blank');
        setSuccess('Payment window opened. Your balance will update automatically once confirmed.');
      } else {
        const { data } = await paymentAPI.monetbilInitiate(parseFloat(amount));
        window.location.href = data.paymentUrl;
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to initiate payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>Deposit Funds</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>Add money to your account balance</p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Form */}
        <div className="card fade-up">
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem', fontSize: '1.05rem' }}>Make a Deposit</h2>

          {error && <div className="alert alert-error">⚠ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <form onSubmit={handleDeposit}>
            {/* Method selector */}
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {['fapshi', 'monetbil'].map(m => (
                  <button
                    key={m} type="button"
                    onClick={() => setMethod(m)}
                    style={{
                      padding: '1rem', borderRadius: 12, cursor: 'pointer', border: '2px solid',
                      borderColor: method === m ? 'var(--accent)' : 'var(--border)',
                      background: method === m ? 'rgba(108,99,255,0.1)' : 'var(--bg3)',
                      color: method === m ? 'var(--accent)' : 'var(--text)',
                      fontFamily: 'inherit', fontWeight: 600, fontSize: '0.9rem',
                      textAlign: 'center', transition: 'all 0.2s',
                    }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem', color: method === m ? 'var(--accent)' : 'var(--muted)' }}>
                      {m === 'fapshi' ? <FaMobileAlt /> : <FaCreditCard />}
                    </div>
                    <div style={{ textTransform: 'capitalize' }}>{m}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 400 }}>
                      {m === 'fapshi' ? 'MTN / Orange Money' : 'MTN / Orange Money'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick amounts */}
            <div className="form-group">
              <label className="form-label">Quick Select ({user?.currency || 'USD'})</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                {AMOUNTS.map(a => (
                  <button key={a} type="button"
                    onClick={() => setAmount(String(a))}
                    style={{
                      padding: '0.6rem', borderRadius: 8, cursor: 'pointer', border: '1px solid',
                      borderColor: amount === String(a) ? 'var(--accent)' : 'var(--border)',
                      background: amount === String(a) ? 'rgba(108,99,255,0.1)' : 'var(--bg3)',
                      color: amount === String(a) ? 'var(--accent)' : 'var(--text)',
                      fontFamily: 'JetBrains Mono', fontSize: '0.85rem', fontWeight: 600,
                      transition: 'all 0.2s',
                    }}>
                    {a.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom amount */}
            <div className="form-group">
              <label className="form-label">Amount ({user?.currency || 'USD'})</label>
              <input
                type="number" className="input" placeholder="Enter custom amount"
                value={amount} onChange={e => setAmount(e.target.value)}
                min="100" step="100"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading || !amount}>
              {loading ? <><span className="spinner" /> Processing…</> : `Deposit ${amount ? parseFloat(amount).toLocaleString() : ''} ${user?.currency || 'USD'}`}
            </button>
          </form>

          <div className="alert alert-info" style={{ marginTop: '1rem', marginBottom: 0 }}>
            ℹ Deposits are credited automatically after payment confirmation via webhook.
          </div>
        </div>

        {/* Transaction history */}
        <div className="card fade-up">
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem', fontSize: '1.05rem' }}>Transaction History</h2>
          {txnLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><span className="spinner" /></div>
          ) : transactions.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No transactions yet</p>
          ) : (
            <div>
              {transactions.map(t => (
                <div key={t.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.8rem 0', borderBottom: '1px solid var(--border)',
                }}>
                  <div>
                    <div style={{ fontFamily: 'JetBrains Mono', fontWeight: 600 }}>
                      +{SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(t.amount).toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.2rem', textTransform: 'capitalize' }}>
                      {t.method} · {new Date(t.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className={`badge badge-${t.status}`}>{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
