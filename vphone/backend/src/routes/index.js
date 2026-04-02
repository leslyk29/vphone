// src/routes/index.js
const router = require('express').Router();
const { authenticate, adminOnly } = require('../middleware/auth');

const authCtrl = require('../controllers/auth.controller');
const payCtrl = require('../controllers/payment.controller');
const orderCtrl = require('../controllers/order.controller');
const adminCtrl = require('../controllers/admin.controller');

// ─── Auth ─────────────────────────────────────────────────────────────────────
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', authenticate, authCtrl.me);
router.post('/auth/forgot-password', authCtrl.forgotPassword);
router.post('/auth/change-password-forgot', authCtrl.changePasswordForgot);
router.post('/auth/reset-password', authCtrl.resetPassword);
router.post('/auth/change-password', authenticate, authCtrl.changePassword);
router.put('/auth/update-currency', authenticate, authCtrl.updateCurrency);

// ─── Payments ─────────────────────────────────────────────────────────────────
router.post('/payments/fapshi/initiate', authenticate, payCtrl.fapshiInitiate);
router.post('/payments/fapshi/webhook', payCtrl.fapshiWebhook);  // public (no auth)
router.post('/payments/monetbil/initiate', authenticate, payCtrl.monetbilInitiate);
router.post('/payments/monetbil/webhook', payCtrl.monetbilWebhook);  // public (no auth)
router.get('/payments/transactions', authenticate, payCtrl.getTransactions);

// ─── Numbers ─────────────────────────────────────────────────────────────────
router.get('/numbers/countries', authenticate, orderCtrl.getCountries);
router.get('/numbers/services/:countryIso', authenticate, orderCtrl.getServices);
router.post('/numbers/buy', authenticate, orderCtrl.buyNumber);
router.get('/numbers/orders', authenticate, orderCtrl.getOrders);
router.get('/numbers/orders/:id', authenticate, orderCtrl.getOrder);
router.get('/numbers/orders/:id/sms', authenticate, orderCtrl.checkSMS);
router.post('/numbers/orders/:id/cancel', authenticate, orderCtrl.cancelOrder);

// ─── Admin ───────────────────────────────────────────────────────────────────
router.get('/admin/users', authenticate, adminOnly, adminCtrl.getUsers);
router.put('/admin/users/:id/balance', authenticate, adminOnly, adminCtrl.adjustBalance);
router.put('/admin/users/:id/toggle', authenticate, adminOnly, adminCtrl.toggleUser);
router.get('/admin/stats', authenticate, adminOnly, adminCtrl.getStats);
router.get('/admin/settings', authenticate, adminOnly, adminCtrl.getSettings);
router.put('/admin/settings', authenticate, adminOnly, adminCtrl.updateSettings);
router.put('/admin/countries/:iso/toggle', authenticate, adminOnly, adminCtrl.toggleCountry);
router.put('/admin/services/:code/toggle', authenticate, adminOnly, adminCtrl.toggleService);
router.get('/admin/deposits', authenticate, adminOnly, adminCtrl.getDeposits);
// Sync endpoints
router.post('/admin/sync/countries', authenticate, adminOnly, adminCtrl.syncCountries);
router.post('/admin/sync/services', authenticate, adminOnly, adminCtrl.syncServices);
// Get all countries/services (with search)
router.get('/admin/countries', authenticate, adminOnly, adminCtrl.getAllCountries);
router.get('/admin/services', authenticate, adminOnly, adminCtrl.getAllServices);
// Pricing endpoints
router.get('/admin/prices', authenticate, adminOnly, adminCtrl.getPrices);
router.put('/admin/prices', authenticate, adminOnly, adminCtrl.updatePrice);

module.exports = router;
