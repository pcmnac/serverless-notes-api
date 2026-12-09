import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
import { context, event } from './helpers.js';

const charges = { create: vi.fn() };
vi.mock('stripe', () => ({
  default: vi.fn(function Stripe() {
    this.charges = charges;
  }),
}));

process.env.STRIPE_SECRET_KEY_PARAM = '/dev/notes/stripeSecretKey';
const { main: billing } = await import('../billing.js');
const ssm = mockClient(SSMClient);

beforeEach(() => {
  ssm.reset();
  charges.create.mockReset();
  ssm
    .on(GetParameterCommand)
    .resolves({ Parameter: { Value: 'sk_test_dummy' } });
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('billing', () => {
  it('reads the key from SSM and charges the tiered amount', async () => {
    charges.create.mockResolvedValue({});
    const response = await billing(
      event({ body: { storage: 21, source: 'tok_visa' } }),
      context,
    );

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({ status: true });
    expect(charges.create).toHaveBeenCalledWith({
      source: 'tok_visa',
      amount: 4200,
      description: 'Scratch charge',
      currency: 'usd',
    });
    expect(ssm.commandCalls(GetParameterCommand)[0].args[0].input).toEqual({
      Name: '/dev/notes/stripeSecretKey',
      WithDecryption: true,
    });
  });

  it('shows a declined card to the caller with 402', async () => {
    charges.create.mockRejectedValue(
      Object.assign(new Error('Your card was declined.'), {
        type: 'StripeCardError',
      }),
    );
    const response = await billing(
      event({ body: { storage: 1, source: 'tok_chargeDeclined' } }),
      context,
    );
    expect(response.statusCode).toBe(402);
    expect(JSON.parse(response.body).error).toBe('Your card was declined.');
  });

  it('hides other Stripe failures', async () => {
    charges.create.mockRejectedValue(
      new Error('Invalid API Key provided: sk_live_123'),
    );
    const response = await billing(
      event({ body: { storage: 1, source: 'tok' } }),
      context,
    );
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('sk_live');
  });

  it('validates the input before charging', async () => {
    for (const body of [
      { storage: 0, source: 'tok' },
      { storage: 1.5, source: 'tok' },
      { storage: 5 },
      {},
    ]) {
      expect((await billing(event({ body }), context)).statusCode).toBe(400);
    }
    expect(charges.create).not.toHaveBeenCalled();
  });
});
