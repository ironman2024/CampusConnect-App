import Razorpay from 'razorpay';
import logger from './logger';

class PaymentService {
  private razorpay: Razorpay;

  constructor() {
    this.razorpay = new Razorpay({
      key_id: 'rzp_test_R6crKzzb3T8xOq',
      key_secret: 'YVpcwkUIZEIcokb3sIKg9I3l'
    });
  }

  // Create Razorpay order for donation
  async createPaymentIntent(amount: number, currency = 'INR', metadata: any = {}) {
    try {
      const order = await this.razorpay.orders.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        notes: metadata
      });

      return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency
      };
    } catch (error) {
      logger.error('Razorpay order creation failed:', error);
      throw new Error('Payment processing failed');
    }
  }

  // Verify Razorpay payment
  async confirmPayment(paymentId: string, orderId: string, signature: string) {
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', 'YVpcwkUIZEIcokb3sIKg9I3l')
        .update(orderId + '|' + paymentId)
        .digest('hex');

      if (expectedSignature === signature) {
        return { status: 'succeeded', paymentId, orderId };
      } else {
        throw new Error('Invalid signature');
      }
    } catch (error) {
      logger.error('Payment verification failed:', error);
      throw new Error('Payment verification failed');
    }
  }

  // Process refund
  async processRefund(paymentId: string, amount?: number) {
    try {
      const refund = await this.razorpay.payments.refund(paymentId, {
        amount: amount ? Math.round(amount * 100) : undefined
      });

      return {
        refundId: refund.id,
        status: refund.status,
        amount: (refund.amount || 0) / 100
      };
    } catch (error) {
      logger.error('Refund processing failed:', error);
      throw new Error('Refund processing failed');
    }
  }

  // Handle webhook events
  async handleWebhook(payload: any, signature: string) {
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || '')
        .update(JSON.stringify(payload))
        .digest('hex');

      if (expectedSignature === signature) {
        return payload;
      } else {
        throw new Error('Invalid webhook signature');
      }
    } catch (error) {
      logger.error('Webhook verification failed:', error);
      throw new Error('Webhook verification failed');
    }
  }
}

export default new PaymentService();