const express = require('express');
const paymentController = require('../controllers/payment.controller');
const validate = require('../middlewares/validate.middleware');
const {
  createSnapPaymentSchema,
  qrisPaymentSchema
} = require('../validations/schemas');

const router = express.Router();

// Midtrans Snap Transaction (QRIS, VA Bank, E-Wallet, Minimarket)
router.post('/create', validate(createSnapPaymentSchema), paymentController.createSnapTransaction);

// Midtrans Direct QRIS Charge
router.post('/qris', validate(qrisPaymentSchema), paymentController.createQrisCharge);

// Midtrans Webhook Notification
router.post('/webhook', paymentController.handleWebhook);

// Check Payment Status directly from Midtrans + sync DB
router.get('/status/:orderId', paymentController.getStatus);

module.exports = router;
