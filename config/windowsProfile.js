const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function profilePath() {
    if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) {
        throw new Error('Run Windows security setup from your Windows account.');
    }
    return path.join(process.env.LOCALAPPDATA, 'Hishob', 'security.dat');
}

// Only ciphertext is persisted. Send secrets through pipes, never command arguments.
function transform(input, operation) {
    const command = `
        $ErrorActionPreference = 'Stop'
        Add-Type -AssemblyName System.Security
        $data = [Convert]::FromBase64String([Console]::In.ReadToEnd())
        $result = [Security.Cryptography.ProtectedData]::${operation}(
            $data, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
        [Console]::Out.Write([Convert]::ToBase64String($result))
    `;
    const exe = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const output = execFileSync(exe, ['-NoProfile', '-NonInteractive', '-Command', command], {
        input: input.toString('base64'), windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
    });
    return Buffer.from(output.toString(), 'base64');
}

function saveProfile(profile) {
    const file = profilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const encrypted = transform(Buffer.from(JSON.stringify(profile)), 'Protect');
    fs.writeFileSync(file, encrypted, { flag: 'wx' });
}

function readProfile() {
    return JSON.parse(transform(fs.readFileSync(profilePath()), 'Unprotect').toString('utf8'));
}

function applyProfile(packaged) {
    if (process.platform === 'win32' && fs.existsSync(profilePath())) {
        const { uri, secret } = readProfile();
        if (!uri || !secret) throw new Error('Incomplete Hishob security profile.');
        process.env.MONGODB_URL = uri;
        process.env.JWT_SECRET = secret;
    } else if (packaged) {
        throw new Error('Run npm.cmd run security:setup in the Hishob project on Windows first.');
    }
}

module.exports = { profilePath, saveProfile, readProfile, applyProfile };
