const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dotenv = require('dotenv');
const ensureSecret = require('../config/setup');

test('setup preserves the database URL and reuses the signing secret', (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hishob-'));
    const file = path.join(dir, '.env');
    t.after(() => {
        fs.unlinkSync(file);
        fs.rmdirSync(dir);
    });
    fs.writeFileSync(file, 'MONGODB_URL=example');
    assert.equal(ensureSecret(file), true);
    const original = fs.readFileSync(file, 'utf8');
    assert.equal(dotenv.parse(original).MONGODB_URL, 'example');
    assert.match(dotenv.parse(original).JWT_SECRET, /^[a-f0-9]{64}$/);
    assert.equal(ensureSecret(file), false);
    assert.equal(fs.readFileSync(file, 'utf8'), original);
});

test('a new sign-in works after expiry with the same secret', (t) => {
    process.env.JWT_SECRET = 'test-only';
    delete process.env.JWT_EXPIRES_IN;
    const { signAuthToken, verifyAuthToken } = require('../config/auth');
    const user = { _id: '1' };
    const first = signAuthToken(user);
    const later = Date.now() + 8 * 86400000;
    t.mock.method(Date, 'now', () => later);
    assert.throws(() => verifyAuthToken(first), /expired/);
    assert.equal(verifyAuthToken(signAuthToken(user)).sub, user._id);
});
