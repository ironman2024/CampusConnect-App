import Donation from '../models/Donation';
import FundraisingCampaign from '../models/FundraisingCampaign';

export class PaymentIntegrationService {

  static async createStripePayment(amount: number, campaignId: string, donorId: string) {
    try {
      // Stripe integration would go here
      throw new Error('Stripe not configured');
    } catch (error) {
      throw new Error(`Stripe payment failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  static async handleStripeWebhook(event: any) {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.processDonation(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        console.log('Payment failed:', event.data.object.id);
        break;
    }
  }

  static async createPayPalPayment(amount: number, campaignId: string) {
    const paypalAuth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64');
    
    try {
      const tokenResponse = await fetch(`${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${paypalAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      });
      
      const { access_token } = await tokenResponse.json();
      
      const paymentResponse = await fetch(`${process.env.PAYPAL_BASE_URL}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{
            amount: { currency_code: 'USD', value: amount.toString() },
            custom_id: campaignId
          }],
          application_context: {
            return_url: `${process.env.FRONTEND_URL}/donation/success`,
            cancel_url: `${process.env.FRONTEND_URL}/donation/cancel`
          }
        })
      });
      
      return await paymentResponse.json();
    } catch (error) {
      throw new Error(`PayPal payment failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  static async createUPIPayment(amount: number, campaignId: string, donorId: string) {
    // Razorpay UPI integration
    try {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amount * 100, // Convert to paise
          currency: 'INR',
          notes: { campaignId, donorId }
        })
      });
      
      return await response.json();
    } catch (error) {
      throw new Error(`UPI payment failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private static async processDonation(paymentIntent: any) {
    const { campaignId, donorId } = paymentIntent.metadata;
    
    const donation = new Donation({
      donor: donorId,
      campaign: campaignId,
      amount: paymentIntent.amount / 100,
      paymentMethod: 'stripe',
      paymentId: paymentIntent.id,
      status: 'completed'
    });
    
    await donation.save();
    
    // Update campaign total
    await FundraisingCampaign.findByIdAndUpdate(campaignId, {
      $inc: { currentAmount: donation.amount }
    });
  }
}