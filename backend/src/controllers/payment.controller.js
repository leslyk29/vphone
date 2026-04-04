// src/controllers/payment.controller.js
const { v4: uuidv4 } = require('uuid');
const { Transaction, User, sequelize } = require('../models');
const fapshi = require('../services/fapshi.service');
const monetbil = require('../services/monetbil.service');

// ─── FAPSHI ───────────────────────────────────────────────────────────────────

// POST /api/payments/fapshi/initiate
exports.fapshiInitiate = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount < 100) return res.status(400).json({ error: 'Minimum deposit is 100 XAF' });

  const reference = `FAPSHI-${uuidv4()}`;
  try {
    const webhookUrl = `${process.env.APP_URL}/api/payments/fapshi/webhook`;
    const redirectUrl = `${process.env.FRONTEND_URL}/deposit/status?ref=${reference}`;

    const result = await fapshi.initiatePayment({
      amount,
      email: req.user.email,
      reference,
      webhookUrl,
      redirectUrl,
    });

    await Transaction.create({
      userId: req.user.id,
      amount,
      method: 'fapshi',
      status: 'pending',
      reference,
      externalRef: result.transId,
      metadata: result,
    });

    res.json({ paymentLink: result.link, reference, transId: result.transId });
  } catch (err) {
    console.error('[Fapshi initiate]', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to initiate payment' });
  }
};

// POST /api/payments/fapshi/webhook
exports.fapshiWebhook = async (req, res) => {
  const { transId, status, externalId } = req.body;
  if (!transId || !externalId) return res.status(400).json({ error: 'Invalid payload' });

  const t = await sequelize.transaction();
  try {
    const txn = await Transaction.findOne({ where: { reference: externalId }, transaction: t, lock: true });
    if (!txn) { await t.rollback(); return res.status(404).json({ error: 'Transaction not found' }); }
    if (txn.status !== 'pending') { await t.rollback(); return res.json({ ok: true }); }

    const fapshiStatus = (status || '').toUpperCase();
    if (fapshiStatus === 'SUCCESSFUL') {
      txn.status = 'success';
      await txn.save({ transaction: t });
      await User.increment('balance', { by: parseFloat(txn.amount), where: { id: txn.userId }, transaction: t });
    } else if (fapshiStatus === 'FAILED' || fapshiStatus === 'EXPIRED') {
      txn.status = 'failed';
      await txn.save({ transaction: t });
    }

    await t.commit();
    res.json({ ok: true });
  } catch (err) {
    await t.rollback();
    console.error('[Fapshi webhook]', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// ─── MONETBIL ─────────────────────────────────────────────────────────────────

// POST /api/payments/monetbil/initiate
exports.monetbilInitiate = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount < 100) return res.status(400).json({ error: 'Minimum deposit is 100 XAF' });

  const reference = `MONETBIL-${uuidv4()}`;
  try {
    const notifyUrl = `${process.env.APP_URL}/api/payments/monetbil/webhook`;
    const returnUrl = `${process.env.FRONTEND_URL}/deposit/status?ref=${reference}`;

    await Transaction.create({
      userId: req.user.id,
      amount,
      method: 'monetbil',
      status: 'pending',
      reference,
    });

    const paymentUrl = monetbil.generatePaymentUrl({
      amount,
      reference,
      email: req.user.email,
      notifyUrl,
      returnUrl,
    });

    res.json({ paymentUrl, reference });
  } catch (err) {
    console.error('[Monetbil initiate]', err);
    res.status(500).json({ error: 'Failed to initiate payment' });
  }
};

// POST /api/payments/monetbil/webhook
exports.monetbilWebhook = async (req, res) => {
  const { payment_status, payment_ref, item_ref, amount } = req.body;
  if (!item_ref) return res.status(400).json({ error: 'Missing reference' });

  const t = await sequelize.transaction();
  try {
    const txn = await Transaction.findOne({ where: { reference: item_ref }, transaction: t, lock: true });
    if (!txn) { await t.rollback(); return res.status(404).json({ error: 'Transaction not found' }); }
    if (txn.status !== 'pending') { await t.rollback(); return res.json({ ok: true }); }

    if (payment_status === '1' || payment_status === 'success') {
      txn.status = 'success';
      txn.externalRef = payment_ref;
      await txn.save({ transaction: t });
      await User.increment('balance', { by: parseFloat(txn.amount), where: { id: txn.userId }, transaction: t });
    } else {
      txn.status = 'failed';
      await txn.save({ transaction: t });
    }

    await t.commit();
    res.json({ ok: true });
  } catch (err) {
    await t.rollback();
    console.error('[Monetbil webhook]', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// GET /api/payments/transactions
exports.getTransactions = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const where = req.user.role === 'admin' ? {} : { userId: req.user.id };
  const { rows, count } = await Transaction.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ transactions: rows, total: count, page, pages: Math.ceil(count / limit) });
};
