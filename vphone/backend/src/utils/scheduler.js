// src/utils/scheduler.js
const cron = require('node-cron');
const { Order, SMS } = require('../models');
const { Op } = require('sequelize');
const fivesim = require('../services/fivesim.service');
const { updateOrderFromFivesim } = require('../controllers/order.controller');

// ─── Sync 5sim data every 10 minutes ─────────────────────────────────────────
function startSyncJobs() {
  cron.schedule('*/10 * * * *', async () => {
    console.log('[CRON] Syncing 5sim countries & prices...');
    await fivesim.syncCountries();
    await fivesim.syncPrices();
  });
}

// ─── Poll pending orders every 15 seconds ─────────────────────────────────────
function startSMSPolling() {
  cron.schedule('*/15 * * * * *', async () => {
    const pendingOrders = await Order.findAll({
      where: {
        status: 'pending',
        expiresAt: { [Op.gt]: new Date() },
      },
      limit: 50,
    });

    for (const order of pendingOrders) {
      try {
        const data = await fivesim.getOrderStatus(order.fivesimOrderId);
        await updateOrderFromFivesim(order, data);
      } catch (err) {
        // silently skip; will retry next cycle
      }
    }
  });
}

// ─── Auto-expire timed-out orders every minute ───────────────────────────────
function startExpiryJob() {
  cron.schedule('* * * * *', async () => {
    const expired = await Order.findAll({
      where: {
        status: 'pending',
        expiresAt: { [Op.lt]: new Date() },
      },
    });

    for (const order of expired) {
      try {
        await fivesim.cancelOrder(order.fivesimOrderId);
      } catch (_) {}
      order.status = 'timeout';
      await order.save();
    }
  });
}

module.exports = { startSyncJobs, startSMSPolling, startExpiryJob };
