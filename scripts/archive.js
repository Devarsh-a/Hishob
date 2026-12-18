const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const header = Buffer.from('HISHOB01');
const collections = ['users', 'transctions']; // Existing Mongoose collection names.

function encrypt(data, key) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(header);
    const body = Buffer.concat([cipher.update(data), cipher.final()]);
    return Buffer.concat([header, iv, cipher.getAuthTag(), body]);
}

function decrypt(archive, key) {
    if (!archive.subarray(0, 8).equals(header)) throw new Error('Unknown backup format.');
    const cipher = createDecipheriv('aes-256-gcm', key, archive.subarray(8, 20));
    cipher.setAAD(header);
    cipher.setAuthTag(archive.subarray(20, 36));
    return Buffer.concat([cipher.update(archive.subarray(36)), cipher.final()]);
}

function writeBackup(folder, data, key, now = new Date()) {
    fs.mkdirSync(folder, { recursive: true });
    const name = 'Hishob-' + now.toISOString().replace(/:/g, '-') + '.hbk';
    const file = path.join(folder, name);
    fs.writeFileSync(file, encrypt(data, key), { flag: 'wx' });
    if (!decrypt(fs.readFileSync(file), key).equals(data)) throw new Error('Backup verification failed.');
    // Prune only verified backups made with this same key.
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        if (!entry.isFile() || !/^Hishob-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z\.hbk$/.test(entry.name)) continue;
        const old = path.join(folder, entry.name);
        if (now.getTime() - fs.statSync(old).mtimeMs <= 30 * 86400000) continue;
        try { decrypt(fs.readFileSync(old), key); } catch { continue; }
        fs.unlinkSync(old);
    }
    return file;
}

module.exports = { collections, encrypt, decrypt, writeBackup };
