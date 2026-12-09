import Stripe from 'stripe';
import handler, { getUserId, parseBody } from './libs/handler-lib.js';
import { calculateCost } from './libs/billing-lib.js';
import { HttpError, badRequest } from './libs/errors.js';
import { getStripeSecretKey } from './libs/stripe-key.js';
import { logger } from './libs/logger.js';

export const main = handler(async (event) => {
  const userId = getUserId(event);
  const { storage, source } = parseBody(event);
  if (!Number.isInteger(storage) || storage < 1 || storage > 10000) {
    throw badRequest('"storage" must be an integer between 1 and 10000.');
  }
  if (typeof source !== 'string' || source.length === 0) {
    throw badRequest('"source" must be a payment token.');
  }

  const stripe = new Stripe(await getStripeSecretKey());
  try {
    await stripe.charges.create({
      source,
      amount: calculateCost(storage),
      description: 'Scratch charge',
      currency: 'usd',
    });
  } catch (error) {
    // A declined card is the customer's problem and safe to show; anything else is ours.
    if (error?.type === 'StripeCardError')
      throw new HttpError(402, error.message);
    throw error;
  }

  logger.info('Charge created', { userId, storage });
  return { status: true };
});
