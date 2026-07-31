const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

test('400 when management_credentials are missing', async () => {
  const res = await request(app).post('/webhook').send({ idp: {} });
  assert.equal(res.status, 400);
});

test('400 on empty body', async () => {
  const res = await request(app).post('/webhook').send({});
  assert.equal(res.status, 400);
});