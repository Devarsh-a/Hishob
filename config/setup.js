const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

function ensureSecret(file) {
    const contents = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (dotenv.parse(contents).JWT_SECRET) return false;

    fs.appendFileSync(file, `\nJWT_SECRET=${randomBytes(32).toString('hex')}\n`, { mode: 0o600 });
    return true;
}

if (require.main === module) {
    const created = !process.env.JWT_SECRET && ensureSecret(path.resolve(__dirname, '../.env'));
    console.log(created ? 'Created JWT_SECRET in .env.' : 'Kept the existing JWT_SECRET.');
}

module.exports = ensureSecret;
