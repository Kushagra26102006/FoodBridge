const mongoose = require('mongoose');

const connectDB = async () => {
  let uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (uri && (uri.includes('mongodb+srv://') || uri.includes('mongodb://'))) {
    const match = uri.match(/(mongodb(?:\+srv)?:\/\/[^\s"']+)/);
    if (match) uri = match[1];
  }

  // Attempt 1: Connect to Atlas URI
  try {
    console.log('🔄 Connecting to MongoDB Atlas...');
    const conn = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 4000
    });
    console.log(`✅ MongoDB Connected (Atlas): ${conn.connection.host}`);
    return conn;
  } catch (atlasError) {
    console.warn(`⚠️ Atlas connection failed (${atlasError.message}). Attempting fallback to local MongoDB...`);
    
    // Attempt 2: Connect to local MongoDB instance
    try {
      const localUri = 'mongodb://127.0.0.1:27017/foodBridge';
      const localConn = await mongoose.connect(localUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        serverSelectionTimeoutMS: 3000
      });
      console.log(`✅ MongoDB Connected (Local Fallback): 127.0.0.1:27017/foodBridge`);
      return localConn;
    } catch (localError) {
      console.error(`❌ Both Atlas and Local MongoDB connections failed: ${localError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
