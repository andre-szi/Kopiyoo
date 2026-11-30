const paymentService = require('../services/payment.service');
const { successResponse } = require('../utils/response');

class PaymentController {
  async createSnapTransaction(req, res, next) {
    try {
      const result = await paymentService.createSnapTransaction(req.body);
      return successResponse(res, 'Transaksi Midtrans Snap berhasil dibuat', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async createQrisCharge(req, res, next) {
    try {
      const result = await paymentService.chargeQris(req.body);
      return successResponse(res, 'QRIS Midtrans berhasil dibuat', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async handleWebhook(req, res, next) {
    try {
      const updatedOrder = await paymentService.handleWebhook(req.body);
      return successResponse(res, 'Notifikasi webhook Midtrans berhasil diproses', updatedOrder, 200);
    } catch (error) {
      next(error);
    }
  }

  async getStatus(req, res, next) {
    try {
      const statusData = await paymentService.getPaymentStatus(req.params.orderId);
      return successResponse(res, 'Status pembayaran berhasil diambil', statusData, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PaymentController();
