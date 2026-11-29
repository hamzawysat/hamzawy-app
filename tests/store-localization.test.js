const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const store = fs.readFileSync(path.join(__dirname, '../src/screens/shared/StoreScreen.js'), 'utf8');

test('store catalog supports Arabic and English names from API localization fields', () => {
  assert.match(store, /export function localizedStoreText/);
  assert.match(store, /source\.translations\?\.\[language\]\?\.\[field\]/);
  assert.match(store, /source\.i18n\?\.\[language\]\?\.\[field\]/);
  assert.match(store, /source\[\`\$\{field\}\$\{suffix\}\`\]/);
  assert.match(store, /source\[\`\$\{field\}\$\{snake\}\`\]/);
  assert.match(store, /source\[\`\$\{isEnglish \? 'english' : 'arabic'\}\$\{cap\}\`\]/);
});

test('store localizes product names, categories, descriptions, specifications, offers and ads', () => {
  for (const field of ['name', 'category', 'description', 'details', 'offerText', 'subscriptionDuration']) {
    assert.ok(store.includes(`localizedStoreText(item, '${field}', language`), `missing localized ${field}`);
  }
  assert.match(store, /label: localizedStoreText\(categoryInfo/);
  assert.match(store, /localizedStoreText\(order, 'productName', language/);
  assert.match(store, /localizedStoreText\(selected, 'name', language/);
});

test('store search checks localized product and category text in the selected language', () => {
  assert.match(store, /matchesArabicStoreProductSearch\(\{ \.\.\.item/);
  assert.match(store, /normalizedQuery, language\]\)/);
});

test('store keeps the original catalog fields and product identifiers for purchase operations', () => {
  assert.match(store, /productId: String\(selected\._id\)/);
  assert.match(store, /const productId = String\(item\._id\)/);
  assert.match(store, /expectedPrice: Number\(item\.price \|\| 0\)/);
  assert.match(store, /name: String\(item\.name \|\| 'منتج'\)/);
});
