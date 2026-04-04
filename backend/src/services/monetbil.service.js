// src/services/monetbil.service.js
const axios = require('axios');
const crypto = require('crypto');

const MONETBIL_BASE = process.env.MONETBIL_BASE_URL || 'https://api.monetbil.com/widget/v2.1';

/**
 * Generate a Monetbil payment URL (redirect-based flow)
 */
function generatePaymentUrl({ amount, reference, email, firstName, notifyUrl, returnUrl }) {
  const params = new URLSearchParams({
    service: process.env.MONETBIL_SERVICE_KEY,
    amount,
    item_ref: reference,
    user: email,
    first_name: firstName || '',
    notify_url: notifyUrl,
    return_url: returnUrl,
  });
  return `${MONETBIL_BASE}/${process.env.MONETBIL_SERVICE_KEY}?${params.toString()}`;
}

/**
 * Verify Monetbil webhook signature
 */
function verifyWebhookSignature(payload, signature) {
  const expected = crypto
    .createHmac('sha1', process.env.MONETBIL_SERVICE_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
  return expected === signature;
}

/**
 * Check payment status via Monetbil API
 */
async function checkPaymentStatus(paymentRef) {
  const { data } = await axios.post('https://api.monetbil.com/payment/v1/checkPayment', {
    service: process.env.MONETBIL_SERVICE_KEY,
    payment_ref: paymentRef,
  });
  return data; // { status: 1|0|..., amount, ... }
}

module.exports = { generatePaymentUrl, verifyWebhookSignature, checkPaymentStatus };
