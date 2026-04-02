// src/services/fapshi.service.js
const axios = require('axios');

const client = axios.create({
  baseURL: process.env.FAPSHI_BASE_URL || 'https://live.fapshi.com',
  headers: {
    apiuser: process.env.FAPSHI_API_USER,
    apikey: process.env.FAPSHI_API_KEY,
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Initiate a Fapshi payment link
 * @param {Object} opts
 * @param {number} opts.amount - Amount in XAF (CFA)
 * @param {string} opts.email - User email
 * @param {string} opts.reference - Internal reference
 * @param {string} opts.redirectUrl - Where to redirect after payment
 * @param {string} opts.webhookUrl - Webhook URL
 */
async function initiatePayment({ amount, email, reference, redirectUrl, webhookUrl }) {
  const { data } = await client.post('/initiate-pay', {
    amount,
    email,
    externalId: reference,
    redirectUrl,
    webhookUrl,
    message: `VPhone deposit - ${reference}`,
  });
  return data; // { transId, link, status, ... }
}

/**
 * Verify a Fapshi transaction status
 */
async function verifyTransaction(transId) {
  const { data } = await client.get(`/payment-status/${transId}`);
  return data; // { status: 'SUCCESSFUL' | 'PENDING' | 'FAILED', amount, ... }
}

module.exports = { initiatePayment, verifyTransaction };
