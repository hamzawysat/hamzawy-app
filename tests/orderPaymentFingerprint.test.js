'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/screens/AppScreens.js'), 'utf8');
assert.match(source, /paymentMethod:\s*method/, 'payment method is included in the request fingerprint');
assert.match(source, /const requestFingerprintFor\s*=\s*method\s*=>/, 'fingerprint is built consistently for each payment choice');
assert.match(source, /const cashFingerprint = requestFingerprintFor\('cash'\)/, 'cash fallback generates a cash-specific fingerprint');
assert.match(source, /idempotencyKey:\\s*requestKey\\s*\\}\\s*\\}\\s*\\);/, 'cash fallback sends the rotated idempotency key');
console.log('App payment-method fingerprint tests: 4 assertions passed, 0 failed.');
