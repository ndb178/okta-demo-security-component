const { test } = require('node:test');
const assert = require('node:assert/strict');
const { deriveOrigin } = require('../src/services/auth0Token');

test('handles endpoint with no scheme', () => {
  assert.equal(deriveOrigin('tenant.cic-demo-platform.auth0app.com/oauth/token'),
    'https://tenant.cic-demo-platform.auth0app.com');
});
test('handles endpoint with https', () => {
  assert.equal(deriveOrigin('https://tenant.us.auth0.com/oauth/token'),
    'https://tenant.us.auth0.com');
});
test('strips path and trailing slash', () => {
  assert.equal(deriveOrigin('https://tenant.us.auth0.com/oauth/token/'),
    'https://tenant.us.auth0.com');
});