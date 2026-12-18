const mongoose = require('mongoose');

module.exports = async function connectDb() {
    const url = process.env.MONGODB_URL || process.env.MONGODB_URI;
    if (!url) throw new Error('MONGODB_URL is required.');
    if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
    }
    // Connecting alone can succeed even if anonymous collection access is forbidden.
    await mongoose.connection.db.collection('users').findOne({}, { projection: { _id: 1 } });
    return mongoose.connection;
};
