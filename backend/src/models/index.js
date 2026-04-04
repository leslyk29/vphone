// src/models/index.js
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
require('dotenv').config();

// Support both file-based SQLite and server-based databases
const getSequelizeConfig = () => {
  // On Render/production, always use MySQL
  const isProduction = process.env.NODE_ENV === 'production';
  const dbDialect = (process.env.DB_DIALECT || 'mysql').toLowerCase();
  
  // Force MySQL if in production or if we have MySQL credentials
  if (isProduction || process.env.DB_HOST) {
    console.log('🗄️ Using MySQL database');
    return new Sequelize(
      process.env.DB_NAME || 'vphone',
      process.env.DB_USER || 'avnadmin',
      process.env.DB_PASSWORD,
      {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT) || 3306,
        dialect: 'mysql',
        logging: false,
        pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
      }
    );
  }
  
  // Development: use SQLite if DB_DIALECT is explicitly set to sqlite
  if (dbDialect === 'sqlite') {
    console.log('🗄️ Using SQLite database');
    return new Sequelize({
      dialect: 'sqlite',
      storage: path.join(__dirname, '../../vphone.db'),
      logging: false,
    });
  }
  
  // Default fallback to MySQL
  console.log('🗄️ Using MySQL database (default)');
  return new Sequelize(
    process.env.DB_NAME || 'vphone',
    process.env.DB_USER || 'avnadmin',
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT) || 3306,
      dialect: 'mysql',
      logging: false,
      pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    }
  );
};

const sequelize = getSequelizeConfig();

// ─── USER ────────────────────────────────────────────────────────────────────
const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  balance: { type: DataTypes.DECIMAL(12, 4), defaultValue: 0 },
  currency: { type: DataTypes.ENUM('USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF', 'JPY', 'CNY', 'INR', 'AED', 'SGD', 'HKD', 'XAF', 'NGN', 'KES', 'ZAR', 'GHS', 'UGX', 'TZS', 'RWF', 'MWK', 'ZMW'), defaultValue: 'USD' },
  role: { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  resetTokenHash: { type: DataTypes.STRING },
  resetTokenExpires: { type: DataTypes.DATE },
}, { tableName: 'users', timestamps: true });

// ─── TRANSACTION ─────────────────────────────────────────────────────────────
const Transaction = sequelize.define('Transaction', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  amount: { type: DataTypes.DECIMAL(12, 4), allowNull: false },
  method: { type: DataTypes.ENUM('fapshi', 'monetbil'), allowNull: false },
  status: { type: DataTypes.ENUM('pending', 'success', 'failed'), defaultValue: 'pending' },
  reference: { type: DataTypes.STRING, unique: true },
  externalRef: { type: DataTypes.STRING },
  metadata: { type: DataTypes.JSON },
}, { tableName: 'transactions', timestamps: true });

// ─── ORDER ───────────────────────────────────────────────────────────────────
const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  fivesimOrderId: { type: DataTypes.STRING },
  country: { type: DataTypes.STRING, allowNull: false },
  service: { type: DataTypes.STRING, allowNull: false },
  number: { type: DataTypes.STRING },
  price: { type: DataTypes.DECIMAL(12, 4), allowNull: false },  // price charged to user
  costPrice: { type: DataTypes.DECIMAL(12, 4) },                // actual 5sim price
  status: { type: DataTypes.ENUM('pending', 'received', 'canceled', 'timeout', 'finished'), defaultValue: 'pending' },
  expiresAt: { type: DataTypes.DATE },
}, { tableName: 'orders', timestamps: true });

// ─── SMS ─────────────────────────────────────────────────────────────────────
const SMS = sequelize.define('SMS', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, allowNull: false },
  sender: { type: DataTypes.STRING },
  message: { type: DataTypes.TEXT },
  code: { type: DataTypes.STRING },
  receivedAt: { type: DataTypes.DATE },
}, { tableName: 'sms_messages', timestamps: true });

// ─── COUNTRY ─────────────────────────────────────────────────────────────────
const Country = sequelize.define('Country', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  iso: { type: DataTypes.STRING(10), unique: true },
  prefix: { type: DataTypes.STRING(10) },
  isEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'countries', timestamps: true });

// ─── SERVICE ─────────────────────────────────────────────────────────────────
const Service = sequelize.define('Service', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  code: { type: DataTypes.STRING, allowNull: false },
  isEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'services', timestamps: true });

// ─── PRICE ───────────────────────────────────────────────────────────────────
const Price = sequelize.define('Price', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  countryIso: { type: DataTypes.STRING(10), allowNull: false },
  serviceCode: { type: DataTypes.STRING, allowNull: false },
  cost: { type: DataTypes.DECIMAL(12, 4) },       // raw 5sim price (in RUB)
  costUsd: { type: DataTypes.DECIMAL(12, 4) },    // converted to USD
  count: { type: DataTypes.INTEGER, defaultValue: 0 },
  rate: { type: DataTypes.DECIMAL(12, 4) },
}, { tableName: 'prices', timestamps: true });

// ─── SETTINGS ────────────────────────────────────────────────────────────────
const Setting = sequelize.define('Setting', {
  key: { type: DataTypes.STRING, primaryKey: true },
  value: { type: DataTypes.TEXT },
}, { tableName: 'settings', timestamps: true });

// ─── ASSOCIATIONS ────────────────────────────────────────────────────────────
User.hasMany(Transaction, { foreignKey: 'userId' });
Transaction.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Order, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId' });

Order.hasMany(SMS, { foreignKey: 'orderId' });
SMS.belongsTo(Order, { foreignKey: 'orderId' });

module.exports = { sequelize, User, Transaction, Order, SMS, Country, Service, Price, Setting };
