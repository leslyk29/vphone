// src/services/fivesim.service.js
const axios = require('axios');
const { Country, Service, Price, Setting } = require('../models');

const client = axios.create({
  baseURL: process.env.FIVESIM_BASE_URL || 'https://5sim.net/v1',
  headers: { Authorization: `Bearer ${process.env.FIVESIM_API_KEY}`, Accept: 'application/json' },
  timeout: 15000,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
async function getMarkup() {
  const s = await Setting.findByPk('markup_percent');
  return parseFloat(s?.value || process.env.DEFAULT_MARKUP_PERCENT || '20');
}

function applyMarkup(cost, markupPct) {
  return parseFloat((cost * (1 + markupPct / 100)).toFixed(4));
}

// ─── Sync countries from 5sim ─────────────────────────────────────────────────
async function syncCountries() {
  try {
    const { data } = await client.get('/guest/countries');
    for (const [iso, info] of Object.entries(data)) {
      // Handle prefix field which might be an array or object
      let prefix = '';
      if (Array.isArray(info.prefix)) {
        prefix = info.prefix[0] || '';
      } else if (typeof info.prefix === 'object' && info.prefix !== null) {
        prefix = '';
      } else {
        prefix = String(info.prefix || '');
      }
      
      await Country.upsert({ iso, name: info.text_en || iso, prefix });
    }
    console.log('[5sim] Countries synced');
  } catch (err) {
    console.error('[5sim] Countries sync failed:', err.message);
  }
}

// ─── Sync prices for all countries & services ─────────────────────────────────
async function syncPrices() {
  try {
    const markup = await getMarkup();
    const { data } = await client.get('/guest/prices');
    const bulk = [];
    for (const [country, services] of Object.entries(data)) {
      if (!services || typeof services !== 'object') continue;
      
      for (const [svc, operatorData] of Object.entries(services)) {
        if (!operatorData || typeof operatorData !== 'object') continue;
        
        // Aggregate across operators
        let totalCost = 0, totalCount = 0, entries = 0;
        try {
          for (const op of Object.values(operatorData)) {
            if (op && typeof op === 'object') {
              if (op.cost && typeof op.cost === 'number') { 
                totalCost += op.cost; 
                entries++; 
              }
              if (op.count && typeof op.count === 'number') totalCount += op.count;
            }
          }
        } catch (e) {
          // Skip if operator data parsing fails
          continue;
        }
        
        if (!entries) continue;
        const avgCost = totalCost / entries;
        bulk.push({ countryIso: country, serviceCode: svc, cost: avgCost, costUsd: avgCost, count: totalCount });
        // Upsert service
        await Service.upsert({ code: svc, name: svc.replace(/_/g, ' ') });
      }
    }
    for (const p of bulk) await Price.upsert(p);
    console.log(`[5sim] Prices synced (${bulk.length} entries)`);
  } catch (err) {
    console.error('[5sim] Prices sync failed:', err.message);
  }
}

// ─── Get available services for a country ─────────────────────────────────────
async function getServicesForCountry(countryIso) {
  const markup = await getMarkup();
  const prices = await Price.findAll({ where: { countryIso }, order: [['serviceCode', 'ASC']] });
  return prices.map(p => ({
    service: p.serviceCode,
    cost: p.costUsd,
    displayPrice: applyMarkup(parseFloat(p.costUsd), markup),
    count: p.count,
  }));
}

// ─── Purchase a number ────────────────────────────────────────────────────────
async function purchaseNumber(country, service, operator = 'any') {
  const { data } = await client.get(`/user/buy/activation/${country}/${operator}/${service}`);
  return data; // { id, phone, operator, product, price, status, sms, created_at, ... }
}

// ─── Get order status & SMS ───────────────────────────────────────────────────
async function getOrderStatus(fivesimOrderId) {
  const { data } = await client.get(`/user/check/${fivesimOrderId}`);
  return data;
}

// ─── Cancel order ─────────────────────────────────────────────────────────────
async function cancelOrder(fivesimOrderId) {
  const { data } = await client.get(`/user/cancel/${fivesimOrderId}`);
  return data;
}

// ─── Finish order ─────────────────────────────────────────────────────────────
async function finishOrder(fivesimOrderId) {
  const { data } = await client.get(`/user/finish/${fivesimOrderId}`);
  return data;
}

// ─── Get balance from 5sim ───────────────────────────────────────────────────
async function get5simBalance() {
  const { data } = await client.get('/user/profile');
  return data.balance;
}

// ─── Get all countries from 5sim ──────────────────────────────────────────────
async function getCountries() {
  try {
    const { data } = await client.get('/guest/countries');
    const countries = [];
    for (const [iso, info] of Object.entries(data)) {
      let prefix = '';
      if (Array.isArray(info.prefix)) {
        prefix = info.prefix[0] || '';
      } else if (typeof info.prefix === 'object' && info.prefix !== null) {
        prefix = '';
      } else {
        prefix = String(info.prefix || '');
      }
      countries.push({ iso, name: info.text_en || iso, prefix });
    }
    return countries;
  } catch (err) {
    console.error('[5sim] Get countries failed:', err.message);
    return [];
  }
}

// ─── Get all services from 5sim ───────────────────────────────────────────────
async function getServices() {
  try {
    const { data } = await client.get('/guest/prices');
    const services = new Set();
    for (const [country, countryServices] of Object.entries(data)) {
      if (!countryServices || typeof countryServices !== 'object') continue;
      for (const [serviceCode] of Object.entries(countryServices)) {
        services.add(serviceCode);
      }
    }
    // Convert to array of service objects with proper naming
    const result = Array.from(services).map(code => ({ 
      code, 
      name: code.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) 
    }));
    return result;
  } catch (err) {
    console.error('[5sim] Get services failed:', err.message);
    return [];
  }
}

module.exports = { syncCountries, syncPrices, getServicesForCountry, purchaseNumber, getOrderStatus, cancelOrder, finishOrder, get5simBalance, getMarkup, applyMarkup, getCountries, getServices };
