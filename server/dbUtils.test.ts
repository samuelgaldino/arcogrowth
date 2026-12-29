import test from 'node:test';
import assert from 'node:assert/strict';
import { getDatabaseErrorMessage, isDatabaseUnavailableError } from './dbUtils';

test('classifies ENOTFOUND, ECONNREFUSED, and timeout errors as unavailable', () => {
  assert.equal(
    isDatabaseUnavailableError({ code: 'ENOTFOUND', hostname: 'db.example.supabase.co' }),
    true
  );
  assert.equal(isDatabaseUnavailableError({ code: 'ECONNREFUSED' }), true);
  assert.equal(isDatabaseUnavailableError({ code: '57P03' }), true);
  assert.equal(isDatabaseUnavailableError(new Error('getaddrinfo ENOTFOUND db.foo.supabase.co')), true);
  assert.equal(isDatabaseUnavailableError(new Error('Connection terminated due to connection timeout')), true);
});

test('does not classify application constraint errors as database unavailable', () => {
  assert.equal(isDatabaseUnavailableError({ code: '23505', message: 'duplicate key value' }), false);
  assert.equal(isDatabaseUnavailableError(null), false);
  assert.equal(isDatabaseUnavailableError(new Error('Invalid credentials')), false);
});

test('returns actionable Portuguese guidance for Supabase ENOTFOUND errors', () => {
  const message = getDatabaseErrorMessage({
    code: 'ENOTFOUND',
    hostname: 'db.cjianuyjnseyokdgrctp.supabase.co',
    message: 'getaddrinfo ENOTFOUND db.cjianuyjnseyokdgrctp.supabase.co',
  });
  assert.match(message, /Supabase/);
  assert.match(message, /ENOTFOUND/);
  assert.match(message, /DATABASE_URL/);
});

test('returns clear fallback message for non-network database errors', () => {
  assert.equal(
    getDatabaseErrorMessage({ code: '23505', message: 'duplicate key' }),
    'Erro interno ao consultar o banco de dados.'
  );
});
