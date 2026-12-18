const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { encrypt, decrypt, writeBackup } = require('../scripts/archive');
const { applyProfile } = require('../config/windowsProfile');

test('packaged startup requires a protected profile', { skip: process.platform === 'win32' }, () => {
    assert.throws(() => applyProfile(true), /security:setup/);
    assert.doesNotThrow(() => applyProfile(false));
});

test('installers exclude env files and do not copy secret resources', () => {
    const { build } = require('../package.json');
    assert.ok(build.files.includes('!**/.env*'));
    assert.equal(build.extraResources, undefined);
});

test('encrypted backups require the correct key and reject tampering', () => {
    const key = randomBytes(32);
    const data = Buffer.from('sample financial data');
    const sealed = encrypt(data, key);
    assert.ok(!sealed.includes(data));
    assert.deepEqual(decrypt(sealed, key), data);
    assert.notDeepEqual(sealed, encrypt(data, key));
    assert.throws(() => decrypt(sealed, randomBytes(32)));
    sealed[sealed.length - 1] ^= 1;
    assert.throws(() => decrypt(sealed, key));
});

function tempFolder(t) {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'hishob-test-'));
    t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
    return folder;
}

test('retention prunes only old backups under the same key', t => {
    const dir = tempFolder(t);
    const key = randomBytes(32);
    const data = Buffer.from('test');
    const old = writeBackup(dir, data, key, new Date(0));
    const other = writeBackup(dir, data, randomBytes(32), new Date(1));
    for (const file of [old, other]) fs.utimesSync(file, 1, 1);
    const current = writeBackup(dir, data, key);
    assert.ok(!fs.existsSync(old));
    assert.ok(fs.existsSync(other));
    assert.deepEqual(decrypt(fs.readFileSync(current), key), data);
});

test('restore preserves BSON identifiers, dates and transaction links', t => {
    const { BSON, ObjectId } = require('mongoose').mongo;
    const dir = tempFolder(t);
    const id = new ObjectId();
    const user = { _id: id, name: 'Sample' };
    const trx = { userid: String(id), date: new Date(), amount: 10 };
    const data = Buffer.from(JSON.stringify({
        users: BSON.serialize(user).toString('base64'),
        transctions: BSON.serialize(trx).toString('base64'),
    }));
    const key = randomBytes(32);
    const keyPath = path.join(dir, 'test.key');
    fs.writeFileSync(keyPath, key.toString('hex'));
    const file = writeBackup(dir, data, key);
    const output = path.join(dir, 'restore');
    require('node:child_process').execFileSync(process.execPath, [
        path.resolve(__dirname, '../scripts/security.js'), 'extract', file, output, keyPath,
    ]);
    for (const [name, expected] of [['users', user], ['transctions', trx]]) {
        assert.deepEqual(BSON.deserialize(fs.readFileSync(path.join(output, name + '.bson'))), expected);
    }
});

test('API listens on loopback and only allows expected browser origins', async t => {
    const mongoose = require('mongoose');
    t.mock.method(mongoose, 'connect', async () => {});
    Object.defineProperty(mongoose.connection, 'db', {
        configurable: true, value: { collection: () => ({ findOne: async () => null }) },
    });
    t.after(() => { delete mongoose.connection.db; });
    process.env.MONGODB_URL = 'mongodb://127.0.0.1/test';
    process.env.CLIENT_ORIGIN = 'http://localhost:3000';
    const { server } = await require('../server').startServer({ port: 0 });
    t.after(() => server.close());
    const { address, port } = server.address();
    assert.equal(address, '127.0.0.1');
    for (const origin of ['http://localhost:3000', 'https://example.org']) {
        const res = await fetch('http://127.0.0.1:' + port + '/', { headers: { origin } });
        assert.equal(res.headers.get('access-control-allow-origin'), origin.startsWith('http:') ? origin : null);
    }
});
