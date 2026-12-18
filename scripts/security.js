const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { MongoClient, BSON } = require('mongoose').mongo;
const { profilePath, saveProfile, readProfile } = require('../config/windowsProfile');
const { collections, decrypt, writeBackup } = require('./archive');

const local = 'mongodb://127.0.0.1:27017/test';
const account = 'hishobApp';
const hex = () => randomBytes(32).toString('hex');

async function withDatabase(uri, action) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    try {
        await client.connect();
        return await action(client.db());
    } finally {
        await client.close();
    }
}

async function backup(profile, uri = profile.uri) {
    const data = await withDatabase(uri, async (db) => {
        const archive = {};
        for (const name of collections) {
            const rows = [];
            for await (const doc of db.collection(name).find({}, { raw: true })) {
                if (!(doc instanceof Uint8Array)) throw new Error('Expected raw BSON.');
                rows.push(doc);
            }
            archive[name] = Buffer.concat(rows).toString('base64');
            console.log(name, rows.length);
        }
        return Buffer.from(JSON.stringify(archive));
    });
    const file = writeBackup(profile.folder, data, Buffer.from(profile.key, 'hex'));
    console.log('Verified encrypted backup:', file);
}

async function setup() {
    const dir = path.dirname(profilePath());
    if (fs.existsSync(profilePath())) {
        console.log('Profile already exists. Keeping all keys. Run npm.cmd run security:check.');
        return;
    }
    const env = require('dotenv').parse(fs.readFileSync(path.resolve(__dirname, '../.env')));
    if ((env.MONGODB_URL || env.MONGODB_URI) !== local) {
        throw new Error('Unexpected database. This setup is for the existing local test database only.');
    }
    const password = hex();
    const profile = {
        uri: `mongodb://${account}:${password}@127.0.0.1:27017/test?authSource=test`,
        secret: hex(), key: hex(),
        folder: process.argv[3] ? path.resolve(process.argv[3]) : path.join(dir, 'Backups'),
    };
    await withDatabase(local, async (db) => {
        const existing = await db.command({ usersInfo: account });
        if (existing.users.length) throw new Error('Account exists. No user was changed.');
        const admin = await db.admin().command({ usersInfo: 1 });
        if (!admin.users.length) throw new Error('Create the MongoDB administrator first.');
        await backup(profile, local);
        saveProfile(profile);
        const saved = readProfile();
        if (saved.uri !== profile.uri || saved.key !== profile.key) throw new Error('Profile verification failed.');
        await db.command({ createUser: account, pwd: password, roles: [{ role: 'readWrite', db: 'test' }] });
    });
    await withDatabase(profile.uri, db => db.collection('users').findOne({}, { projection: { _id: 1 } }));
    console.log('Profile ready. Save your recovery key using npm.cmd run backup:key before enabling authorization.');
}

async function check(profile) {
    await withDatabase(profile.uri, async db => {
        const status = await db.command({ connectionStatus: 1 });
        if (!status.authInfo.authenticatedUsers.some(u => u.user === account && u.db === 'test')) {
            throw new Error('App authentication failed.');
        }
        for (const name of collections) console.log(name, await db.collection(name).countDocuments());
    });
    const denied = await withDatabase(local, async db => {
        try { await db.collection('users').findOne({}, { projection: { _id: 1 } }); }
        catch (error) { if (error.code === 13) return true; throw error; }
        return false;
    });
    if (!denied) throw new Error('Anonymous access is still enabled.');
    console.log('App login works and anonymous reads are blocked.');
}

function extract() {
    const [, , , file, output, keyFile] = process.argv;
    const key = keyFile ? fs.readFileSync(keyFile, 'utf8').trim() : readProfile().key;
    const data = JSON.parse(decrypt(fs.readFileSync(file), Buffer.from(key, 'hex')).toString());
    fs.mkdirSync(output, { mode: 0o700 });
    for (const name of collections) {
        const bytes = Buffer.from(data[name], 'base64');
        for (let start = 0; start < bytes.length;) {
            const length = bytes.readInt32LE(start);
            if (length < 5 || length > bytes.length - start) throw new Error('Invalid BSON.');
            BSON.deserialize(bytes.subarray(start, start + length));
            start += length;
        }
        fs.writeFileSync(path.join(output, name + '.bson'), bytes, { flag: 'wx', mode: 0o600 });
    }
    console.log('Extracted plaintext BSON. Keep these files private.');
}

function schedule() {
    readProfile();
    const command = `
        $ErrorActionPreference = 'Stop'
        $user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
        $action = New-ScheduledTaskAction -Execute $env:HISHOB_NODE -Argument ('"' + $env:HISHOB_SCRIPT + '" backup')
        $trigger = New-ScheduledTaskTrigger -Daily -At '19:00'
        $principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
        Register-ScheduledTask -TaskName 'Hishob encrypted backup' -Action $action -Trigger $trigger -Principal $principal -Settings $settings
    `;
    execFileSync(path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', command], {
        stdio: 'inherit', env: { ...process.env, HISHOB_NODE: process.execPath, HISHOB_SCRIPT: __filename },
    });
}

async function main() {
    switch (process.argv[2]) {
        case 'setup': return setup();
        case 'check': return check(readProfile());
        case 'backup': return backup(readProfile());
        case 'extract': return extract();
        case 'schedule': return schedule();
        case 'key':
            fs.writeFileSync(process.argv[3], readProfile().key, { flag: 'wx', mode: 0o600 });
            console.log('Recovery key exported. Keep it offline, separate from backups.');
            return;
        default: throw new Error('Unknown action.');
    }
}

main().catch(error => {
    console.error(error.constructor === Error && !error.message.includes('mongodb') && !error.message.includes('Command failed')
        ? error.message : 'Operation failed. Check the MongoDB service, Windows profile, permissions and file paths.');
    process.exitCode = 1;
});
