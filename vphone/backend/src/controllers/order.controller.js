// src/controllers/order.controller.js
const { Order, SMS, User, Country, Service, Price, sequelize } = require('../models');
const fivesim = require('../services/fivesim.service');

// GET /api/numbers/countries
exports.getCountries = async (req, res) => {
  const countries = await Country.findAll({ where: { isEnabled: true }, order: [['name', 'ASC']] });
  res.json(countries);
};

// GET /api/numbers/services/:countryIso
exports.getServices = async (req, res) => {
  const { countryIso } = req.params;
  const services = await fivesim.getServicesForCountry(countryIso);
  // Filter by enabled services
  const enabledServices = await Service.findAll({ where: { isEnabled: true } });
  const enabledCodes = new Set(enabledServices.map(s => s.code));
  res.json(services.filter(s => enabledCodes.has(s.service)));
};

// POST /api/numbers/buy
exports.buyNumber = async (req, res) => {
  const { country, service, operator } = req.body;
  if (!country || !service) return res.status(400).json({ error: 'Country and service required' });

  const markup = await fivesim.getMarkup();

  // Get price
  const priceRecord = await Price.findOne({ where: { countryIso: country, serviceCode: service } });
  if (!priceRecord) return res.status(404).json({ error: 'Service not available for this country' });

  const displayPrice = fivesim.applyMarkup(parseFloat(priceRecord.costUsd), markup);

  const t = await sequelize.transaction();
  try {
    // Check and deduct balance
    const user = await User.findByPk(req.user.id, { transaction: t, lock: true });
    if (parseFloat(user.balance) < displayPrice) {
      await t.rollback();
      return res.status(402).json({ error: 'Insufficient balance' });
    }

    user.balance = parseFloat(user.balance) - displayPrice;
    await user.save({ transaction: t });

    // Purchase from 5sim
    let fivesimData;
    try {
      fivesimData = await fivesim.purchaseNumber(country, service, operator || 'any');
    } catch (apiErr) {
      await t.rollback();
      console.error('[5sim purchase]', apiErr.response?.data || apiErr.message);
      return res.status(502).json({ error: 'Failed to purchase number from provider' });
    }

    const expiresAt = new Date(Date.now() + 20 * 60 * 1000); // 20 min default
    const order = await Order.create({
      userId: req.user.id,
      fivesimOrderId: String(fivesimData.id),
      country,
      service,
      number: fivesimData.phone,
      price: displayPrice,
      costPrice: priceRecord.costUsd,
      status: 'pending',
      expiresAt,
    }, { transaction: t });

    await t.commit();
    res.status(201).json({ order, number: fivesimData.phone, balance: user.balance });
  } catch (err) {
    await t.rollback();
    console.error('[buy number]', err);
    res.status(500).json({ error: 'Purchase failed' });
  }
};

// GET /api/numbers/orders
exports.getOrders = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const where = req.user.role === 'admin' ? {} : { userId: req.user.id };
  const { rows, count } = await Order.findAndCountAll({
    where,
    include: [{ model: SMS }],
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ orders: rows, total: count, page, pages: Math.ceil(count / limit) });
};

// GET /api/numbers/orders/:id
exports.getOrder = async (req, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, ...(req.user.role !== 'admin' ? { userId: req.user.id } : {}) },
    include: [{ model: SMS }],
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
};

// GET /api/numbers/orders/:id/sms — manually refresh SMS
exports.checkSMS = async (req, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, ...(req.user.role !== 'admin' ? { userId: req.user.id } : {}) },
    include: [{ model: SMS }],
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (['finished', 'canceled', 'timeout'].includes(order.status)) {
    return res.json(order);
  }

  try {
    const fiveData = await fivesim.getOrderStatus(order.fivesimOrderId);
    await updateOrderFromFivesim(order, fiveData);
    await order.reload({ include: [{ model: SMS }] });
  } catch (err) {
    console.error('[checkSMS]', err.message);
  }

  res.json(order);
};

// POST /api/numbers/orders/:id/cancel
exports.cancelOrder = async (req, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['pending'].includes(order.status)) return res.status(400).json({ error: 'Order cannot be canceled' });

  try {
    await fivesim.cancelOrder(order.fivesimOrderId);
    order.status = 'canceled';
    await order.save();
    // Refund balance
    await User.increment('balance', { by: parseFloat(order.price), where: { id: req.user.id } });
    res.json({ message: 'Order canceled and balance refunded', order });
  } catch (err) {
    console.error('[cancelOrder]', err.message);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
};

// Helper: update order status from 5sim data
async function updateOrderFromFivesim(order, data) {
  const statusMap = { PENDING: 'pending', RECEIVED: 'received', CANCELED: 'canceled', TIMEOUT: 'timeout', FINISHED: 'finished' };
  const newStatus = statusMap[(data.status || '').toUpperCase()] || order.status;
  order.status = newStatus;
  await order.save();

  if (data.sms && Array.isArray(data.sms)) {
    for (const smsItem of data.sms) {
      await SMS.findOrCreate({
        where: { orderId: order.id, sender: smsItem.sender, message: smsItem.text },
        defaults: { sender: smsItem.sender, message: smsItem.text, code: smsItem.code, receivedAt: new Date(smsItem.created_at || Date.now()) },
      });
    }
  }
}

module.exports.updateOrderFromFivesim = updateOrderFromFivesim;
