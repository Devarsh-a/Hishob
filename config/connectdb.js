const mongoose=require('mongoose')
const color=require('colors')
const conectdb = async()=>{
    try {
        const url = process.env.MONGODB_URL || process.env.MONGODB_URI;
        if (!url) {
            throw new Error('MONGODB_URL is required.');
        }

        if (mongoose.connection.readyState === 1) {
            return mongoose.connection;
        }

        await mongoose.connect(url, {
            serverSelectionTimeoutMS: 5000,
        })
        console.log(`server running on port ${mongoose.connection.host}`.bgCyan);
        return mongoose.connection;
    } catch (err) {
        console.log(`${err}`.bgRed);
        throw err;
    }
}
module.exports=conectdb
