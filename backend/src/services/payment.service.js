const crypto = require('crypto');
const midtransClient = require('midtrans-client');
const prisma = require('../config/database');
const config = require('../config/environment');

// Initialize Midtrans Snap (Sandbox) - supports QRIS, VA Bank, E-Wallet, Minimarket
const snap = new midtransClient.Snap({
  isProduction: false,
  serverKey: config.MIDTRANS_SERVER_KEY
});

// Initialize Midtrans Core API (Sandbox) - kept for direct QRIS / Core API compatibility
const coreApi = new midtransClient.CoreApi({
  isProduction: false,
  serverKey: config.MIDTRANS_SERVER_KEY
});

class PaymentService {
  /**
   * Create Midtrans Snap Transaction (QRIS, Virtual Account, E-Wallet, Minimarket)
   */
  async createSnapTransaction({
    orderId,
    grossAmount,
    items = [],
    customerDetails = {},
    customerName,
    customerEmail
  }) {
    if (!config.MIDTRANS_SERVER_KEY) {
      const error = new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi di server.');
      error.statusCode = 500;
      throw error;
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId }, { orderNumber: orderId }]
      },
      include: { items: true }
    });

    const midtransOrderId = order ? order.orderNumber : String(orderId);
    const amount = Math.round(Number(grossAmount));

    // Reuse existing snapToken if order is still pending and token was already generated for same amount
    if (order && order.snapToken && order.paymentStatus === 'Pending' && order.totalAmount === amount) {
      return {
        orderId: midtransOrderId,
        dbOrderId: order.id,
        grossAmount: amount,
        snapToken: order.snapToken,
        redirectUrl: order.snapRedirectUrl || `https://app.sandbox.midtrans.com/snap/v2/vtweb/${order.snapToken}`
      };
    }

    // Build item_details from payload items or DB order items
    const sourceItems = items && items.length > 0 ? items : (order?.items || []);
    const itemDetails = sourceItems.map((it, idx) => ({
      id: String(it.id || it.coffeeId || `ITEM-${idx + 1}`).slice(0, 50),
      price: Math.round(Number(it.price)),
      quantity: Math.round(Number(it.quantity)),
      name: String(it.name || 'Kopi Gayo').slice(0, 50)
    }));

    // Ensure sum(item_details) === gross_amount as required by Midtrans Snap
    if (itemDetails.length > 0) {
      const itemsSum = itemDetails.reduce((sum, it) => sum + (it.price * it.quantity), 0);
      const diff = amount - itemsSum;

      if (diff > 0) {
        if (order && order.shippingCost > 0 && diff === order.shippingCost) {
          itemDetails.push({
            id: 'SHIPPING',
            price: order.shippingCost,
            quantity: 1,
            name: `Ongkir (${order.courier || 'Kurir'})`.slice(0, 50)
          });
        } else {
          itemDetails.push({
            id: 'SHIPPING-FEE',
            price: diff,
            quantity: 1,
            name: 'Ongkos Kirim & Biaya Layanan'
          });
        }
      } else if (diff < 0) {
        itemDetails.push({
          id: 'DISCOUNT',
          price: diff,
          quantity: 1,
          name: 'Diskon Voucher / Kupon'
        });
      }
    }

    const parameter = {
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: amount
      },
      customer_details: {
        first_name: customerDetails.first_name || customerName || order?.customerName || 'Pelanggan Kopiyoo',
        email: customerDetails.email || customerEmail || order?.customerEmail || 'customer@kopigayo.id',
        phone: customerDetails.phone || order?.customerPhone || undefined
      },
      ...(itemDetails.length > 0 ? { item_details: itemDetails } : {})
    };

    const transaction = await snap.createTransaction(parameter);

    if (order) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          snapToken: transaction.token,
          snapRedirectUrl: transaction.redirect_url
        }
      });
    }

    return {
      orderId: midtransOrderId,
      dbOrderId: order?.id || null,
      grossAmount: amount,
      snapToken: transaction.token,
      redirectUrl: transaction.redirect_url
    };
  }

  /**
   * Charge QRIS via Midtrans Sandbox Core API (direct QRIS flow)
   */
  async chargeQris({ orderId, grossAmount, customerName, customerEmail }) {
    if (!config.MIDTRANS_SERVER_KEY) {
      const error = new Error('MIDTRANS_SERVER_KEY belum dikonfigurasi di server.');
      error.statusCode = 500;
      throw error;
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId }, { orderNumber: orderId }]
      }
    });

    const midtransOrderId = order ? order.orderNumber : String(orderId);
    const amount = Math.round(Number(grossAmount));

    const parameter = {
      payment_type: 'qris',
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: amount
      },
      customer_details: {
        first_name: customerName || order?.customerName || 'Pelanggan Kopiyoo',
        email: customerEmail || order?.customerEmail || 'customer@kopigayo.id'
      },
      qris: {
        acquirer: 'gopay'
      }
    };

    const chargeResponse = await coreApi.charge(parameter);

    const qrAction = Array.isArray(chargeResponse.actions)
      ? chargeResponse.actions.find((action) => action.name === 'generate-qr-code')
      : null;

    const qrImageUrl = qrAction ? qrAction.url : null;

    if (!qrImageUrl) {
      const error = new Error('Midtrans tidak mengembalikan URL QRIS (generate-qr-code).');
      error.statusCode = 502;
      throw error;
    }

    if (order) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: 'QRIS',
          transactionId: chargeResponse.transaction_id || order.transactionId,
          qrImageUrl
        }
      });
    }

    return {
      orderId: midtransOrderId,
      dbOrderId: order?.id || null,
      grossAmount: amount,
      qrImageUrl,
      transactionId: chargeResponse.transaction_id || null,
      transactionStatus: chargeResponse.transaction_status || 'pending',
      expiryTime: chargeResponse.expiry_time || null,
      actions: chargeResponse.actions || []
    };
  }

  /**
   * Handle Midtrans Webhook Notification & verify SHA512 signature_key
   */
  async handleWebhook(notification) {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      transaction_id,
      payment_type
    } = notification || {};

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      const error = new Error('Payload notifikasi Midtrans tidak lengkap.');
      error.statusCode = 400;
      throw error;
    }

    const rawSignature = `${order_id}${status_code}${gross_amount}${config.MIDTRANS_SERVER_KEY}`;
    const expectedSignature = crypto.createHash('sha512').update(rawSignature).digest('hex');

    if (expectedSignature !== signature_key) {
      const error = new Error('Signature key Midtrans tidak valid.');
      error.statusCode = 403;
      throw error;
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: order_id }, { orderNumber: order_id }]
      }
    });

    if (!order) {
      const error = new Error(`Pesanan dengan order_id "${order_id}" tidak ditemukan.`);
      error.statusCode = 404;
      throw error;
    }

    const updateData = this.mapMidtransStatusToOrderUpdate(
      transaction_status,
      fraud_status,
      transaction_id || order.transactionId,
      payment_type
    );

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: updateData,
      include: { items: true }
    });

    return updatedOrder;
  }

  /**
   * Check live payment status directly from Midtrans Snap API and sync Prisma DB
   */
  async getPaymentStatus(orderId) {
    let order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId }, { orderNumber: orderId }]
      },
      include: { items: true }
    });

    const lookupId = order ? order.orderNumber : String(orderId);
    let midtransStatus = null;
    let midtransResponse = null;

    if (!order || order.paymentStatus !== 'Paid') {
      try {
        midtransResponse = await snap.transaction.status(lookupId);
        midtransStatus = midtransResponse.transaction_status;

        if (order && midtransResponse.transaction_status) {
          const updateData = this.mapMidtransStatusToOrderUpdate(
            midtransResponse.transaction_status,
            midtransResponse.fraud_status,
            midtransResponse.transaction_id || order.transactionId,
            midtransResponse.payment_type
          );

          if (
            updateData.paymentStatus !== order.paymentStatus ||
            updateData.status !== order.status ||
            (updateData.paymentMethod && updateData.paymentMethod !== order.paymentMethod)
          ) {
            order = await prisma.order.update({
              where: { id: order.id },
              data: updateData,
              include: { items: true }
            });
          }
        }
      } catch (err) {
        console.warn(`[Midtrans Snap Status Check] ${lookupId}:`, err.message);
      }
    }

    if (!order) {
      const error = new Error('Pesanan tidak ditemukan.');
      error.statusCode = 404;
      throw error;
    }

    const isPaid = order.paymentStatus === 'Paid';

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      isPaid,
      paymentLabel: isPaid ? 'Sudah Dibayar (PAID)' : order.paymentStatus,
      paymentMethod: order.paymentMethod,
      transactionId: order.transactionId,
      snapToken: order.snapToken,
      snapRedirectUrl: order.snapRedirectUrl,
      qrImageUrl: order.qrImageUrl,
      paidAt: order.paidAt,
      totalAmount: order.totalAmount,
      midtransStatus: midtransStatus || (isPaid ? 'settlement' : 'pending')
    };
  }

  formatPaymentType(paymentType) {
    if (!paymentType) return null;
    const mapping = {
      qris: 'QRIS',
      gopay: 'GoPay',
      shopeepay: 'ShopeePay',
      bank_transfer: 'Virtual Account',
      echannel: 'Mandiri Bill / VA',
      permata: 'Permata VA',
      bca_va: 'BCA Virtual Account',
      bni_va: 'BNI Virtual Account',
      bri_va: 'BRI Virtual Account',
      cstore: 'Minimarket (Alfamart / Indomaret)',
      credit_card: 'Kartu Kredit / Debit'
    };
    return mapping[paymentType] || paymentType.toUpperCase();
  }

  mapMidtransStatusToOrderUpdate(transactionStatus, fraudStatus, transactionId, paymentType) {
    const isPaid =
      transactionStatus === 'settlement' ||
      (transactionStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));

    const formattedMethod = this.formatPaymentType(paymentType);

    if (isPaid) {
      return {
        status: 'Dikonfirmasi',
        paymentStatus: 'Paid',
        paidAt: new Date(),
        transactionId,
        ...(formattedMethod ? { paymentMethod: formattedMethod } : {})
      };
    }

    if (['deny', 'cancel', 'expire', 'failure'].includes(transactionStatus)) {
      return {
        status: 'Dibatalkan',
        paymentStatus: 'Failed',
        transactionId,
        ...(formattedMethod ? { paymentMethod: formattedMethod } : {})
      };
    }

    return {
      status: 'Menunggu Pembayaran',
      paymentStatus: 'Pending',
      transactionId,
      ...(formattedMethod ? { paymentMethod: formattedMethod } : {})
    };
  }
}

module.exports = new PaymentService();
