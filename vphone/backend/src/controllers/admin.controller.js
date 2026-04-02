// src/controllers/admin.controller.js
const { User, Transaction, Order, Country, Service, Setting, sequelize } = require('../models');
const { Op } = require('sequelize');

// GET /api/admin/users
exports.getUsers = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const { rows, count } = await User.findAndCountAll({
    attributes: { exclude: ['password'] },
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ users: rows, total: count, page, pages: Math.ceil(count / limit) });
};

// PUT /api/admin/users/:id/balance
exports.adjustBalance = async (req, res) => {
  const { amount, note } = req.body;
  if (amount === undefined) return res.status(400).json({ error: 'Amount required' });

  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.balance = Math.max(0, parseFloat(user.balance) + parseFloat(amount));
  await user.save();

  // Log as a transaction
  await Transaction.create({
    userId: user.id,
    amount: Math.abs(amount),
    method: 'fapshi',
    status: 'success',
    reference: `ADMIN-${Date.now()}`,
    metadata: { note: note || 'Admin adjustment', by: req.user.id, delta: amount },
  });

  res.json({ user: { id: user.id, email: user.email, balance: user.balance } });
};

// PUT /api/admin/users/:id/toggle
exports.toggleUser = async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.isActive = !user.isActive;
  await user.save();
  res.json({ id: user.id, isActive: user.isActive });
};

// GET /api/admin/stats
exports.getStats = async (req, res) => {
  const [userCount, txnCount, orderCount] = await Promise.all([
    User.count(),
    Transaction.count({ where: { status: 'success' } }),
    Order.count(),
  ]);
  const [revenue] = await sequelize.query(
    `SELECT SUM(amount) as total FROM transactions WHERE status='success'`
  );
  res.json({ users: userCount, transactions: txnCount, orders: orderCount, revenue: revenue[0]?.total || 0 });
};

// GET /api/admin/settings
exports.getSettings = async (req, res) => {
  const settings = await Setting.findAll();
  const obj = {};
  settings.forEach(s => (obj[s.key] = s.value));
  res.json(obj);
};

// PUT /api/admin/settings
exports.updateSettings = async (req, res) => {
  const { markup_percent } = req.body;
  if (markup_percent !== undefined) {
    await Setting.upsert({ key: 'markup_percent', value: String(markup_percent) });
  }
  res.json({ message: 'Settings updated' });
};

// PUT /api/admin/countries/:iso/toggle
exports.toggleCountry = async (req, res) => {
  const country = await Country.findOne({ where: { iso: req.params.iso } });
  if (!country) return res.status(404).json({ error: 'Country not found' });
  country.isEnabled = !country.isEnabled;
  await country.save();
  res.json({ iso: country.iso, isEnabled: country.isEnabled });
};

// PUT /api/admin/services/:code/toggle
exports.toggleService = async (req, res) => {
  const service = await Service.findOne({ where: { code: req.params.code } });
  if (!service) return res.status(404).json({ error: 'Service not found' });
  service.isEnabled = !service.isEnabled;
  await service.save();
  res.json({ code: service.code, isEnabled: service.isEnabled });
};

// GET /api/admin/deposits
exports.getDeposits = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const { rows, count } = await Transaction.findAndCountAll({
    include: [{ model: User, attributes: ['email'] }],
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ transactions: rows, total: count, page, pages: Math.ceil(count / limit) });
};

// POST /api/admin/sync/countries - Fetch countries from 5sim and sync to DB
exports.syncCountries = async (req, res) => {
  try {
    const fivesim = require('../services/fivesim.service');
    const countries = await fivesim.getCountries();
    
    // Upsert each country
    for (const country of countries) {
      await Country.upsert({
        iso: country.iso,
        name: country.name,
        prefix: country.prefix || '',
        isEnabled: true,
      });
    }
    
    const allCountries = await Country.findAll();
    res.json(allCountries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/admin/sync/services - Fetch services from 5sim and sync to DB
exports.syncServices = async (req, res) => {
  try {
    const fivesim = require('../services/fivesim.service');
    const services = await fivesim.getServices();
    
    // Upsert each service
    for (const service of services) {
      await Service.upsert({
        code: service.code,
        name: service.name,
        isEnabled: true,
      });
    }
    
    const allServices = await Service.findAll();
    res.json(allServices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/admin/countries?search=...
exports.getAllCountries = async (req, res) => {
  const search = req.query.search || '';
  const countries = await Country.findAll({
    where: search ? {
      [Op.or]: [
        { name: { [Op.like]: `%${search}%` } },
        { iso: { [Op.like]: `%${search}%` } },
      ],
    } : {},
  });
  res.json(countries);
};

// GET /api/admin/services?search=...
exports.getAllServices = async (req, res) => {
  const search = req.query.search || '';
  const services = await Service.findAll({
    where: search ? {
      [Op.or]: [
        { name: { [Op.like]: `%${search}%` } },
        { code: { [Op.like]: `%${search}%` } },
      ],
    } : {},
  });
  res.json(services);
};

// GET /api/admin/prices?country=...&service=...
exports.getPrices = async (req, res) => {
  const { country, service } = req.query;
  const where = {};
  if (country) where.countryIso = country;
  if (service) where.serviceCode = service;
  
  const Price = require('../models').Price;
  const prices = await Price.findAll({ where });
  res.json(prices);
};

// PUT /api/admin/prices - Update or create custom price
exports.updatePrice = async (req, res) => {
  const { countryIso, serviceCode, cost, costUsd } = req.body;
  
  if (!countryIso || !serviceCode) {
    return res.status(400).json({ error: 'Country ISO and service code required' });
  }
  
  const Price = require('../models').Price;
  const price = await Price.upsert({
    countryIso,
    serviceCode,
    cost: parseFloat(cost),
    costUsd: parseFloat(costUsd),
    count: 1,
    rate: parseFloat(cost),
  });
  
  res.json({ message: 'Price updated', price });
};
