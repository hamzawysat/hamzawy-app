'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/screens/client/ClientDashboard.js'), 'utf8');

test('new client service request uses the unified service cost wording', () => {
  const start = source.indexOf('const priceLabel =');
  assert.notEqual(start, -1, 'the service price label must exist');
  const end = source.indexOf(';', start);
  const labelExpression = source.slice(start, end + 1);
  assert.match(labelExpression, /تكلفة الخدمة:/, 'fixed and ranged prices must use تكلفة الخدمة');
  assert.match(labelExpression, /تتحدد تكلفة الخدمة بعد المعاينة/, 'inspection-based prices must use the same terminology');
  assert.doesNotMatch(labelExpression, /أجرة الوحدة|تكلفة الوحدة/, 'old per-unit wording must not return');
  assert.match(source, /التكلفة المعروضة هي تكلفة الخدمة فقط/, 'the explanatory note must use the same wording');
});
