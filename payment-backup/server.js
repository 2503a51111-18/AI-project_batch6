/**
 * Wanderly — Express dev server
 * Serves the frontend at http://localhost:3000
 * Also provides mock payment API endpoints at /api/pay/*
 */

const express = require('express');
const path    = require('path');
const crypto  = require('crypto');

const app  = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

/* ───────── helpers ───────── */
const uid = (p) => p + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();

/* Deterministic card outcome based on card number last 4 digits */
function cardOutcome(cardNo) {
  const digits = String(cardNo).replace(/\D/g, '');
  const last4  = digits.slice(-4);
  if (last4 === '0002') return { status: 'declined', code: 'INSUFFICIENT_FUNDS', msg: 'Insufficient funds on the card.' };
  if (last4 === '0003') return { status: 'declined', code: 'DO_NOT_HONOUR',       msg: 'Card declined by issuing bank.' };
  if (last4 === '0005') return { status: 'declined', code: 'CARD_EXPIRED',         msg: 'Your card appears to be expired.' };
  return { status: 'authorized' };
}

/* ───────── API routes ───────── */

/**
 * POST /api/pay/order
 * Creates a demo payment order and returns an order_id.
 */
app.post('/api/pay/order', (req, res) => {
  const { amount, currency = 'INR', receipt } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const order = {
    id:         uid('ord'),
    amount,            // paise (multiply rupees × 100)
    currency,
    receipt:    receipt || uid('rcpt'),
    status:    'created',
    created_at: Date.now(),
  };
  res.json(order);
});

/**
 * POST /api/pay/verify-card
 * Validates card and returns whether 3DS OTP is required.
 */
app.post('/api/pay/verify-card', (req, res) => {
  const { card_number, expiry, cvv } = req.body;
  if (!card_number) return res.status(400).json({ error: 'Missing card number' });

  const digits = String(card_number).replace(/\D/g, '');
  if (digits.length !== 16) return res.status(400).json({ error: 'Card number must be 16 digits' });

  const outcome = cardOutcome(digits);
  if (outcome.status === 'declined') {
    return res.json({ status: 'declined', code: outcome.code, message: outcome.msg });
  }

  /* Determine card network */
  let network = 'Unknown';
  if (/^4/.test(digits))         network = 'Visa';
  else if (/^5[1-5]/.test(digits)) network = 'Mastercard';
  else if (/^6/.test(digits))    network = 'RuPay';
  else if (/^3[47]/.test(digits))  network = 'Amex';

  /* Issue demo OTP reference */
  const otp_ref = uid('OTP');
  res.json({ status: 'otp_required', network, otp_ref, masked: `****-****-****-${digits.slice(-4)}` });
});

/**
 * POST /api/pay/verify-otp
 * Validates OTP (any 6-digit code is accepted in demo; "000000" fails).
 */
app.post('/api/pay/verify-otp', (req, res) => {
  const { otp, otp_ref, order_id } = req.body;
  if (!otp) return res.status(400).json({ error: 'OTP required' });
  if (otp.trim() === '000000') {
    return res.json({ status: 'failed', message: 'Incorrect OTP. Please try again.' });
  }
  if (otp.trim().length !== 6) {
    return res.json({ status: 'failed', message: 'OTP must be 6 digits.' });
  }
  /* Success */
  res.json({
    status:        'captured',
    payment_id:    uid('pay'),
    order_id:      order_id || uid('ord'),
    method:        'card',
    captured_at:   new Date().toISOString(),
  });
});

/**
 * POST /api/pay/upi-intent
 * Returns a demo UPI deep-link / collect reference.
 */
app.post('/api/pay/upi-intent', (req, res) => {
  const { vpa, order_id } = req.body;
  if (!vpa) return res.status(400).json({ error: 'UPI VPA required' });
  /* Validate VPA format */
  if (!/^[\w.\-+]+@[\w]+$/.test(vpa)) {
    return res.json({ status: 'invalid_vpa', message: 'Enter a valid UPI ID like name@upi or number@paytm' });
  }

  res.json({
    status:         'pending',
    collect_ref:    uid('upi'),
    vpa,
    order_id:       order_id || uid('ord'),
    expires_in:     300,       // seconds
  });
});

/**
 * POST /api/pay/upi-poll
 * Simulates UPI collect status polling (auto-succeeds after 2 calls or on force).
 */
const upiPollCount = {};
app.post('/api/pay/upi-poll', (req, res) => {
  const { collect_ref, force_success } = req.body;
  if (!collect_ref) return res.status(400).json({ error: 'Missing collect_ref' });

  upiPollCount[collect_ref] = (upiPollCount[collect_ref] || 0) + 1;

  if (force_success || upiPollCount[collect_ref] >= 2) {
    delete upiPollCount[collect_ref];
    return res.json({
      status:      'captured',
      payment_id:  uid('pay'),
      collect_ref,
      method:      'upi',
      captured_at: new Date().toISOString(),
    });
  }
  res.json({ status: 'pending', collect_ref });
});

/**
 * POST /api/pay/wallet
 * Deducts from wallet (server-side demo — just echoes confirmation).
 */
app.post('/api/pay/wallet', (req, res) => {
  const { amount, order_id } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  res.json({
    status:      'captured',
    payment_id:  uid('pay'),
    order_id:    order_id || uid('ord'),
    method:      'wallet',
    captured_at: new Date().toISOString(),
  });
});

/* Catch-all → serve index.html for client-side routing */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  🌍  Wanderly running at  http://localhost:${PORT}\n`);
});
