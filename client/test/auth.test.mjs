import test from 'node:test';
import assert from 'node:assert/strict';
import { clearAuthSession, isAuthenticated, setAuthSession } from '../src/auth.js';

test('signing out removes the saved user and token', (t) => {
  const data = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => data.get(key),
      setItem: (key, value) => data.set(key, value),
      removeItem: key => data.delete(key),
    },
  });
  t.after(() => delete globalThis.localStorage);
  setAuthSession({ user: { name: 'Test' }, token: 'test' });
  assert.equal(isAuthenticated(), true);
  clearAuthSession();
  assert.equal(isAuthenticated(), false);
  assert.equal(data.size, 0);
});
