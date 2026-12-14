'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const promo = read('src/screens/shared/ReferralCard.js');
const client = read('src/screens/client/ClientDashboard.js');
const technician = read('src/screens/technician/TechnicianDashboard.js');

assert.match(promo, /api\('\/referrals\/me\/' \+ kind/);
assert.match(promo, /setEnabled\(result\?\.enabled !== false\)/);
assert.match(promo, /if \(enabled !== true\) return null/);
assert.match(client, /ReferralPromo session=\{session\} kind="client"/);
assert.match(technician, /ReferralPromo session=\{session\} kind="fanni"/);

console.log('Referral toggle visibility tests: 5 assertions passed, 0 failed.');
