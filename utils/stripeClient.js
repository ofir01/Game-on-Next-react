
import Stripe from 'stripe';

//עושים ככה בגלל שימוש ב DOCKER,כדי שלא יהיה חסר ב-STRIPE_SECRET_KEY
let stripeClient;
export const getStripe = () => {
  if (!stripeClient) { //יווצר רק פעם אחת, כדי לא ליצור חיבור חדש ל-Stripe בכל קריאה
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is missing');
    }
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}