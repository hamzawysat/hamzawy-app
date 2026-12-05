import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = relative => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const appScreens = read('src/screens/AppScreens.js');
const appState = read('src/hooks/useAppState.js');
const clientDashboard = read('src/screens/client/ClientDashboard.js');
const technicianDashboard = read('src/screens/technician/TechnicianDashboard.js');

test('fixed-price client orders submit a payment choice and offer a cash fallback', () => {
  assert.match(appState, /paymentMethod: 'cash'/);
  assert.match(appScreens, /servicePricing\.pricingType === 'fixed'/);
  assert.match(appScreens, /const paymentMethod = String\(form\.paymentMethod/);
  assert.match(appScreens, /savedPaymentMethod = String\(order\?\.paymentMethod/);
  assert.match(clientDashboard, /<View style=\{\{ marginBottom: 14, padding: 14/);
  assert.match(appScreens, /CLIENT_WALLET_INSUFFICIENT_FOR_FIXED_ORDER/);
  assert.match(appScreens, /paymentMethod: 'cash'/);
  assert.match(clientDashboard, /طريقة الدفع \*/);
  assert.match(clientDashboard, /محفظة ساتڤيو/);
  assert.match(clientDashboard, /\/payment-method/);
});

test('fixed-price technician jobs use direct acceptance instead of offer submission', () => {
  assert.match(appScreens, /\/direct-accept/);
  assert.match(appScreens, /order\.servicePricingType === 'fixed'/);
  assert.match(technicianDashboard, /قبول الطلب — /);
  assert.match(technicianDashboard, /item\.client\.paymentMethod === 'cash'/);
  assert.match(technicianDashboard, /item\.client\.paymentMethod === 'wallet'/);
});
