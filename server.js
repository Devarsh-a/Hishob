const express = require('express');
const cors = require('cors');
const path = require('path');
const { applyProfile } = require('./config/windowsProfile');
const morgan = require("morgan");
const dotenv = require("dotenv");
const connectdb = require("./config/connectdb");
const securityHeaders = require('./middleware/securityHeaders');

if (!process.versions.electron || process.defaultApp) {
    dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });
}

let dbConnectionPromise;

const resolveCorsOptions = () => {
    const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

    if (configuredOrigins.length === 0) {
        configuredOrigins.push('http://localhost:3000', 'http://127.0.0.1:3000');
        if (process.versions.electron) configuredOrigins.push('null', 'file://');
    }

    return {
        origin(origin, callback) {
            if (!origin || configuredOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(null, false);
        },
    };
};

const createApp = () => {
    const app = express();

    app.disable('x-powered-by');
    app.use(morgan('dev'));
    app.use(securityHeaders);
    app.use(express.json({ limit: '100kb' }));
    app.use(cors(resolveCorsOptions()));

    app.use('/api/v1/users', require('./routers/userRoute'));
    app.use('/api/v1/transactions', require('./routers/transactionRoute'));

    app.use((req, res) => {
        res.status(404).json({ success: false, message: 'Route not found.' });
    });

    return app;
};

const ensureDbConnection = async () => {
    if (!dbConnectionPromise) {
        dbConnectionPromise = connectdb();
    }

    return dbConnectionPromise;
};

const startServer = async ({ port = process.env.PORT || 5000, packaged = false } = {}) => {
    applyProfile(packaged);
    await ensureDbConnection();

    const app = createApp();

    return new Promise((resolve, reject) => {
        const server = app.listen(port, '127.0.0.1', () => {
            console.log(`Server running on port ${port}`);
            resolve({ app, server, port });
        });
        server.once('error', reject);
    });
};

if (require.main === module) {
    startServer().catch(() => {
        console.error('Startup failed. Check MongoDB, the security profile and API port.');
        process.exit(1);
    });
}

module.exports = { createApp, startServer };
