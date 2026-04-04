// src/pages/Admin.js
import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';

function Tab({ label, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding: '0.6rem 1.2rem', borderRadius: 8, cursor: 'pointer', border: 'none',
      background: active ? 'rgba(108,99,255,0.15)' : 'transparent',
      color: active ? 'var(--accent)' : 'var(--muted)',
      fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: active ? 600 : 400,
      transition: 'all 0.2s',
    }}>{label}</button>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [countries, setCountries] = useState([]);
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState({ markup_percent: 20 });
  const [loading, setLoading] = useState(true);
  const [balanceModal, setBalanceModal] = useState(null);
  const [balanceDelta, setBalanceDelta] = useState('');
  const [balanceNote, setBalanceNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [priceModal, setPriceModal] = useState(null);
  const [priceForm, setPriceForm] = useState({ cost: '', costUsd: '' });
  const [countrySearch, setCountrySearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [s, u, d, st, c, sv] = await Promise.all([
          adminAPI.getStats().catch(e => { console.error('Stats error:', e); return { data: {} }; }),
          adminAPI.getUsers().catch(e => { console.error('Users error:', e); return { data: { users: [] } }; }),
          adminAPI.getDeposits().catch(e => { console.error('Deposits error:', e); return { data: { transactions: [] } }; }),
          adminAPI.getSettings().catch(e => { console.error('Settings error:', e); return { data: {} }; }),
          adminAPI.getAllCountries().catch(e => { console.error('Countries error:', e); return { data: [] }; }),
          adminAPI.getAllServices().catch(e => { console.error('Services error:', e); return { data: [] }; }),
        ]);
        
        setStats(s.data);
        setUsers(u.data.users || []);
        setDeposits(d.data.transactions || []);
        setSettings(st.data);
        setCountries(c.data || []);
        setServices(sv.data || []);
      } catch (err) {
        console.error('Failed to load admin data:', err);
        setMsg('Error loading data');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await adminAPI.updateSettings({ markup_percent: parseFloat(settings.markup_percent) });
      setMsg('Settings saved!');
      setTimeout(() => setMsg(''), 3000);
    } finally { setSaving(false); }
  };

  const handleAdjustBalance = async () => {
    if (!balanceDelta) return;
    try {
      await adminAPI.adjustBalance(balanceModal.id, parseFloat(balanceDelta), balanceNote);
      setUsers(users.map(u => u.id === balanceModal.id ? { ...u, balance: parseFloat(u.balance) + parseFloat(balanceDelta) } : u));
      setBalanceModal(null); setBalanceDelta(''); setBalanceNote('');
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  const handleToggleUser = async (user) => {
    await adminAPI.toggleUser(user.id);
    setUsers(users.map(u => u.id === user.id ? { ...u, isActive: !u.isActive } : u));
  };

  const handleSyncCountries = async () => {
    setSyncing(true);
    try {
      const { data } = await adminAPI.syncCountries();
      setCountries(data);
      setMsg(`Synced ${data.length} countries!`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setMsg('Failed to sync countries');
    } finally { setSyncing(false); }
  };

  const handleSyncServices = async () => {
    setSyncing(true);
    try {
      const { data } = await adminAPI.syncServices();
      setServices(data);
      setMsg(`Synced ${data.length} services!`);
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setMsg('Failed to sync services');
    } finally { setSyncing(false); }
  };

  const handleOpenPriceModal = (countryIso, serviceCode) => {
    setPriceModal({ countryIso, serviceCode });
    setPriceForm({ cost: '', costUsd: '' });
  };

  const handleSavePrice = async () => {
    if (!priceForm.cost || !priceForm.costUsd) {
      alert('Please fill in all price fields');
      return;
    }
    try {
      await adminAPI.updatePrice(priceModal.countryIso, priceModal.serviceCode, parseFloat(priceForm.cost), parseFloat(priceForm.costUsd));
      setPriceModal(null);
      setMsg('Price updated!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Error updating price');
    }
  };

  const filteredCountries = countries.filter(c =>
    c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.iso.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const filteredServices = services.filter(s =>
    s.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
    s.code.toLowerCase().includes(serviceSearch.toLowerCase())
  );

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><span className="spinner spinner-lg" /></div>;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>⬟ Admin Panel</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>Platform management</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1.5rem', background: 'var(--bg2)', padding: '0.4rem', borderRadius: 10, width: 'fit-content', border: '1px solid var(--border)' }}>
        {['overview', 'users', 'deposits', 'pricing', 'settings'].map(t => (
          <Tab key={t} label={t.charAt(0).toUpperCase() + t.slice(1)} active={tab === t} onClick={() => setTab(t)} />
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && stats && (
        <div>
          <div className="grid-4" style={{ marginBottom: '2rem' }}>
            {[
              { label: 'Total Users', value: stats.users },
              { label: 'Total Orders', value: stats.orders },
              { label: 'Deposits', value: stats.transactions },
              { label: 'Revenue', value: `${parseFloat(stats.revenue || 0).toLocaleString()} XAF` },
            ].map(item => (
              <div key={item.label} className="card fade-up">
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 700, marginTop: '0.3rem', fontFamily: 'JetBrains Mono' }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Email</th><th>Balance</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td><span className="mono">{parseFloat(u.balance).toFixed(2)} XAF</span></td>
                    <td><span className={`badge badge-${u.role === 'admin' ? 'finished' : 'received'}`}>{u.role}</span></td>
                    <td>
                      <span className={`badge badge-${u.isActive ? 'success' : 'failed'}`}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setBalanceModal(u); setBalanceDelta(''); setBalanceNote(''); }}>
                          Edit Balance
                        </button>
                        <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`} onClick={() => handleToggleUser(u)}>
                          {u.isActive ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deposits */}
      {tab === 'deposits' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>User</th><th>Amount</th><th>Method</th><th>Status</th><th>Reference</th><th>Date</th></tr>
              </thead>
              <tbody>
                {deposits.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontSize: '0.85rem' }}>{d.User?.email || '—'}</td>
                    <td><span className="mono">{parseFloat(d.amount).toLocaleString()} XAF</span></td>
                    <td style={{ textTransform: 'capitalize' }}>{d.method}</td>
                    <td><span className={`badge badge-${d.status}`}>{d.status}</span></td>
                    <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--muted)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.reference}</td>
                    <td style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{new Date(d.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pricing */}
      {tab === 'pricing' && (
        <div>
          {msg && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{msg}</div>}
          
          {/* Sync Buttons */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <button className="btn btn-ghost" onClick={handleSyncCountries} disabled={syncing}>
              {syncing ? 'Syncing…' : '↻ Sync Countries'}
            </button>
            <button className="btn btn-ghost" onClick={handleSyncServices} disabled={syncing}>
              {syncing ? 'Syncing…' : '↻ Sync Services'}
            </button>
          </div>

          {/* Countries Table */}
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1rem' }}>Countries</h2>
            <input
              type="text"
              className="input"
              placeholder="Search countries…"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              style={{ marginBottom: '1rem' }}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Flag</th><th>Name</th><th>ISO</th><th>Prefix</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {filteredCountries.map(c => (
                    <tr key={c.iso}>
                      <td style={{ fontSize: '1.5rem' }}>
                        {(() => {
                          const codePoints = c.iso.toUpperCase().split('').map(char => 127397 + char.charCodeAt(0));
                          return String.fromCodePoint(...codePoints);
                        })()}
                      </td>
                      <td>{c.name}</td>
                      <td className="mono">{c.iso}</td>
                      <td style={{ color: 'var(--muted)' }}>+{c.prefix}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleOpenPriceModal(c.iso, '')}>
                          Set Prices
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Services Table */}
          <div className="card">
            <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1rem' }}>Services</h2>
            <input
              type="text"
              className="input"
              placeholder="Search services…"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              style={{ marginBottom: '1rem' }}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Name</th><th>Code</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {filteredServices.map(s => (
                    <tr key={s.code}>
                      <td>{s.name}</td>
                      <td className="mono">{s.code}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleOpenPriceModal('', s.code)}>
                          Set Prices
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Settings */}
      {tab === 'settings' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem', fontSize: '1rem' }}>Platform Settings</h2>
          {msg && <div className="alert alert-success">{msg}</div>}
          <div className="form-group">
            <label className="form-label">Markup Percentage (%)</label>
            <input
              type="number" className="input"
              value={settings.markup_percent || 20}
              onChange={e => setSettings({ ...settings, markup_percent: e.target.value })}
              min="0" max="500" step="1"
            />
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.4rem' }}>
              Applied globally on top of 5sim prices. E.g. 20% markup on a 100 XAF number → 120 XAF to user.
            </p>
          </div>
          <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      )}

      {/* Balance Modal */}
      {balanceModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 400 }}>
            <h2 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Adjust Balance</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{balanceModal.email}</p>
            <div className="form-group">
              <label className="form-label">Amount (positive = add, negative = deduct)</label>
              <input type="number" className="input" value={balanceDelta} onChange={e => setBalanceDelta(e.target.value)} placeholder="e.g. 500 or -200" step="1" />
            </div>
            <div className="form-group">
              <label className="form-label">Note (optional)</label>
              <input type="text" className="input" value={balanceNote} onChange={e => setBalanceNote(e.target.value)} placeholder="Reason…" />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-primary" onClick={handleAdjustBalance}>Apply</button>
              <button className="btn btn-ghost" onClick={() => setBalanceModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Price Modal */}
      {priceModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 400 }}>
            <h2 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Set Custom Price</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              {priceModal.countryIso ? `Country: ${countries.find(c => c.iso === priceModal.countryIso)?.name}` : ''}
              {priceModal.serviceCode ? `Service: ${services.find(s => s.code === priceModal.serviceCode)?.name}` : ''}
            </p>
            <div className="form-group">
              <label className="form-label">Cost (XAF)</label>
              <input type="number" className="input" value={priceForm.cost} onChange={e => setPriceForm({ ...priceForm, cost: e.target.value })} placeholder="e.g. 100" step="0.01" />
            </div>
            <div className="form-group">
              <label className="form-label">Cost USD ($)</label>
              <input type="number" className="input" value={priceForm.costUsd} onChange={e => setPriceForm({ ...priceForm, costUsd: e.target.value })} placeholder="e.g. 0.50" step="0.01" />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-primary" onClick={handleSavePrice}>Save Price</button>
              <button className="btn btn-ghost" onClick={() => setPriceModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
