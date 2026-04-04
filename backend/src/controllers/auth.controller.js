// src/controllers/auth.controller.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { body, validationResult } = require('express-validator');

const generateToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register
exports.register = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const existing = await User.findOne({ where: { email } });
      if (existing) return res.status(409).json({ error: 'Email already registered' });

      const hashed = await bcrypt.hash(password, 12);
      const user = await User.create({ email, password: hashed, currency: 'USD' });
      const token = generateToken(user);
      res.status(201).json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          balance: user.balance, 
          currency: user.currency,
          role: user.role 
        } 
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
];

// POST /api/auth/login
exports.login = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      if (!user.isActive) return res.status(403).json({ error: 'Account disabled' });

      const token = generateToken(user);
      res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          balance: user.balance, 
          currency: user.currency,
          role: user.role 
        } 
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
];

// GET /api/auth/me
exports.me = async (req, res) => {
  const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password', 'resetTokenHash', 'resetTokenExpires'] } });
  res.json(user);
};

// POST /api/auth/forgot-password
exports.forgotPassword = [
  body('email').isEmail().normalizeEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email } = req.body;
    try {
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(404).json({ error: 'Email not found' });
      }

      res.status(200).json({ message: 'Email verified. Proceed to reset password.' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to verify email' });
    }
  }
];

// POST /api/auth/change-password-forgot
exports.changePasswordForgot = [
  body('email').isEmail().normalizeEmail(),
  body('newPassword').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, newPassword } = req.body;
    try {
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const hashed = await bcrypt.hash(newPassword, 12);
      await user.update({ password: hashed });

      res.status(200).json({ message: 'Password changed successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Password change failed' });
    }
  }
];

// POST /api/auth/reset-password
exports.resetPassword = [
  body('token').notEmpty(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { token, password } = req.body;
    try {
      const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const user = await User.findOne({
        where: {
          resetTokenHash,
          resetTokenExpires: { [require('sequelize').Op.gt]: new Date() }
        }
      });

      if (!user) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }

      const hashed = await bcrypt.hash(password, 12);
      await user.update({ 
        password: hashed, 
        resetTokenHash: null, 
        resetTokenExpires: null 
      });

      res.status(200).json({ message: 'Password reset successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Password reset failed' });
    }
  }
];

// POST /api/auth/change-password
exports.changePassword = [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { currentPassword, newPassword } = req.body;
    try {
      const user = await User.findByPk(req.user.id);
      
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

      const hashed = await bcrypt.hash(newPassword, 12);
      await user.update({ password: hashed });

      res.status(200).json({ message: 'Password changed successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Password change failed' });
    }
  }
];

// PUT /api/auth/update-currency
exports.updateCurrency = [
  body('currency').isIn(['USD', 'XAF', 'NGN', 'KES', 'ZAR', 'GHS', 'UGX', 'TZS', 'RWF', 'MWK', 'ZMW', 'ETB', 'EGP', 'MAD', 'MUR', 'SOS']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { currency } = req.body;
    try {
      const user = await User.findByPk(req.user.id);
      await user.update({ currency });

      res.json({ 
        message: 'Currency updated', 
        user: { 
          id: user.id, 
          email: user.email, 
          balance: user.balance, 
          currency: user.currency 
        } 
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Currency update failed' });
    }
  }
];
