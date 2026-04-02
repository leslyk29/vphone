// src/pages/BuyNumber.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { numberAPI, SUPPORTED_CURRENCIES } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { FaVk, FaTelegram, FaWhatsapp, FaFacebook, FaGoogle, FaInstagram, FaTwitter, FaTiktok, FaUber, FaAmazon, FaViber, FaPhone } from 'react-icons/fa';

const SERVICE_ICONS = {
  vk: FaVk,
  telegram: FaTelegram,
  whatsapp: FaWhatsapp,
  viber: FaViber,
  facebook: FaFacebook,
  google: FaGoogle,
  instagram: FaInstagram,
  twitter: FaTwitter,
  tiktok: FaTiktok,
  uber: FaUber,
  amazon: FaAmazon,
};

// Country flag emoji mapping
const getCountryFlag = (iso) => {
  if (!iso || iso.length !== 2) return '🌍';
  const codePoints = iso
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

export default function BuyNumber() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchCountry, setSearchCountry] = useState('');

  useEffect(() => {
    numberAPI.getCountries()
      .then(r => setCountries(r.data))
      .finally(() => setLoadingCountries(false));
  }, []);

  useEffect(() => {
    if (!selectedCountry) { setServices([]); return; }
    setLoadingServices(true);
    setSelectedService(null);
    numberAPI.getServices(selectedCountry)
      .then(r => setServices(r.data))
      .catch(() => setServices([]))
      .finally(() => setLoadingServices(false));
  }, [selectedCountry]);

  const handleBuy = async () => {
    if (!selectedService) return;
    setError('');
    if (parseFloat(user?.balance || 0) < selectedService.displayPrice) {
      return setError('Insufficient balance. Please deposit more funds.');
    }
    setBuying(true);
    try {
      const { data } = await numberAPI.buyNumber({ country: selectedCountry, service: selectedService.service });
      await refreshUser();
      navigate(`/orders/${data.order.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Purchase failed');
    } finally {
      setBuying(false);
    }
  };

  const filteredServices = services.filter(s => s.service.toLowerCase().includes(search.toLowerCase()));
  const filteredCountries = countries.filter(c => 
    c.name.toLowerCase().includes(searchCountry.toLowerCase()) || 
    c.iso.toLowerCase().includes(searchCountry.toLowerCase())
  );

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '-0.03em' }}>Buy Virtual Number</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>
          Balance: <strong style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono' }}>{SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {parseFloat(user?.balance || 0).toFixed(2)}</strong>
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}

      {/* Show selected country and service if chosen */}
      {(selectedCountry || selectedService) && (
        <div className="card fade-up" style={{ marginBottom: '1.5rem', background: 'rgba(108,99,255,0.05)', border: '1px solid rgba(108,99,255,0.2)' }}>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {selectedCountry && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '1.5rem' }}>{getCountryFlag(selectedCountry)}</span>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>COUNTRY</div>
                  <div style={{ fontWeight: 600 }}>{countries.find(c => c.iso === selectedCountry)?.name || selectedCountry}</div>
                </div>
                <button
                  onClick={() => { setSelectedCountry(''); setServices([]); setSelectedService(null); }}
                  style={{
                    background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 4, cursor: 'pointer',
                    color: 'var(--text)', padding: '0.4rem 0.6rem', fontSize: '1rem', display: 'flex', alignItems: 'center',
                    transition: 'all 0.2s', marginLeft: '0.5rem',
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(255,0,0,0.2)'}
                  onMouseLeave={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                >
                  ✕
                </button>
              </div>
            )}
            {selectedService && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '1.5rem' }}>
                  {(() => {
                    const IconComp = SERVICE_ICONS[selectedService.service.toLowerCase()];
                    return IconComp ? <IconComp /> : '📲';
                  })()}
                </span>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>SERVICE</div>
                  <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{selectedService.service.replace(/_/g, ' ')}</div>
                </div>
                <button
                  onClick={() => { setSelectedService(null); setSearch(''); }}
                  style={{
                    background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 4, cursor: 'pointer',
                    color: 'var(--text)', padding: '0.4rem 0.6rem', fontSize: '1rem', display: 'flex', alignItems: 'center',
                    transition: 'all 0.2s', marginLeft: '0.5rem',
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(255,0,0,0.2)'}
                  onMouseLeave={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start', gap: '1.5rem' }}>
        {/* Step 1: Country - Show only if not selected or show selected */}
        {!selectedCountry && (
          <div className="card fade-up">
            <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1rem' }}>① Select Country</h2>
            {loadingCountries ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><span className="spinner" /></div>
            ) : (
              <>
                <input
                  className="input"
                  placeholder="Search country…"
                  value={searchCountry}
                  onChange={e => setSearchCountry(e.target.value)}
                  style={{ marginBottom: '0.75rem' }}
                />
                <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', border: '1px solid var(--border)', borderRadius: 8, padding: '0.5rem' }}>
                  {filteredCountries.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.9rem', padding: '1rem', textAlign: 'center' }}>No countries found</p>
                  ) : filteredCountries.map(c => {
                    const selected = selectedCountry === c.iso;
                    return (
                      <button
                        key={c.iso}
                        onClick={() => {
                          setSelectedCountry(c.iso);
                          setSearchCountry('');
                        }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '0.75rem',
                          padding: '0.75rem 1rem', borderRadius: 6, cursor: 'pointer',
                          border: `1px solid ${selected ? 'var(--accent)' : 'transparent'}`,
                          background: selected ? 'rgba(108,99,255,0.1)' : 'var(--bg3)',
                          color: 'var(--text)', textAlign: 'left', width: '100%',
                          fontFamily: 'inherit', transition: 'all 0.15s',
                        }}
                      >
                        <span style={{ fontSize: '1.2rem' }}>{getCountryFlag(c.iso)}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{c.iso}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Step 2: Service - Show only if country selected and service not selected or show selected */}
        {selectedCountry && !selectedService && (
          <div className="card fade-up">
            <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1rem' }}>② Select Service</h2>
            {loadingServices ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><span className="spinner" /></div>
            ) : (
              <>
                <input
                  className="input" placeholder="Search service…" value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ marginBottom: '0.75rem' }}
                />
                <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', border: '1px solid var(--border)', borderRadius: 8, padding: '0.5rem' }}>
                  {filteredServices.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: '0.9rem', padding: '1rem', textAlign: 'center' }}>No services available</p>
                  ) : filteredServices.map(s => {
                    const selected = selectedService?.service === s.service;
                    return (
                      <button
                        key={s.service}
                        onClick={() => { setSelectedService(s); setSearch(''); }}
                        style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '0.75rem 1rem', borderRadius: 6, cursor: 'pointer',
                          border: `1px solid ${selected ? 'var(--accent)' : 'transparent'}`,
                          background: selected ? 'rgba(108,99,255,0.1)' : 'var(--bg3)',
                          color: 'var(--text)', textAlign: 'left', width: '100%',
                          fontFamily: 'inherit', transition: 'all 0.15s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '1.2rem' }}>
                            {(() => {
                              const IconComp = SERVICE_ICONS[s.service.toLowerCase()];
                              return IconComp ? <IconComp /> : '📲';
                            })()}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', textTransform: 'capitalize' }}>
                              {s.service.replace(/_/g, ' ')}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                              {s.count} available
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: selected ? 'var(--accent)' : 'var(--text)' }}>
                            {SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {s.displayPrice?.toFixed(2)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Step 3: Confirm */}
      {selectedCountry && selectedService && (
        <div className="card fade-up" style={{ marginTop: '1.5rem' }}>
          <h2 style={{ fontWeight: 600, marginBottom: '1.5rem', fontSize: '1rem' }}>③ Confirm & Buy</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>COUNTRY</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                  {countries.find(c => c.iso === selectedCountry)?.name || selectedCountry}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>SERVICE</div>
                <div style={{ fontWeight: 600, marginTop: '0.2rem', textTransform: 'capitalize' }}>
                  {selectedService.service.replace(/_/g, ' ')}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>PRICE</div>
                <div style={{ fontWeight: 700, marginTop: '0.2rem', fontFamily: 'JetBrains Mono', fontSize: '1.1rem', color: 'var(--accent)' }}>
                  {SUPPORTED_CURRENCIES.find(c => c.code === user?.currency)?.symbol || '$'} {selectedService.displayPrice?.toFixed(2)}
                </div>
              </div>
            </div>
            <button className="btn btn-primary" onClick={handleBuy} disabled={buying}>
              {buying ? <><span className="spinner" /> Purchasing…</> : '◈ Buy Number Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
