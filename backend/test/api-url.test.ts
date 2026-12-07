import assert from 'node:assert/strict';
import { it } from 'node:test';
import {
  DEFAULT_PRODUCTION_API_BASE_URL,
  resolveApiBaseUrl,
} from '../../src/lib/api-url.js';

it('uses the deployed API instead of a loopback URL in production', () => {
  assert.equal(resolveApiBaseUrl(undefined, true), DEFAULT_PRODUCTION_API_BASE_URL);
  assert.equal(
    resolveApiBaseUrl('http://localhost:4100/api/', true),
    DEFAULT_PRODUCTION_API_BASE_URL
  );
});

it('keeps explicit remote production and local development API URLs', () => {
  assert.equal(
    resolveApiBaseUrl('https://api.example.org/api/', true),
    'https://api.example.org/api'
  );
  assert.equal(
    resolveApiBaseUrl(undefined, false),
    'http://localhost:4000/api'
  );
});
