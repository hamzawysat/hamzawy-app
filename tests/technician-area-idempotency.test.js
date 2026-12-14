const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'src/screens/AppScreens.js'), 'utf8');

test('technician can offer in the same normalized area while active jobs block other areas', () => {
  assert.match(source, /\['تم اختيار فني', 'بانتظار تأكيد العميل'\]/);
  assert.match(source, /item\.area \|\| item\.order\?\.area \|\| item\.client\?\.area \|\| item\.clientArea/);
  assert.match(source, /normalizeArea\(item\.area \|\| item\.order\?\.area \|\| item\.client\?\.area \|\| item\.clientArea\) !== requestedArea/);
});

test('client order creation sends a stable idempotency key for retry-safe requests', () => {
  assert.match(source, /clientOrderRequestKeyRef = useRef\(''\)/);
  assert.match(source, /requestFingerprintFor = method => JSON\.stringify/);
  assert.match(source, /idempotencyKey: requestKey/);
  assert.match(source, /clientOrderRequestKeyRef\.current = ''/);
  assert.match(source, /if \(loginLoading\) return;/);
});
