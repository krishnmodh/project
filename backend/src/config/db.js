const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

/**
 * Connects Mongoose to MongoDB. Uses an embedded MongoMemoryServer when
 * USE_IN_MEMORY_DB is enabled or MONGODB_URI is empty in non-production mode.
 */
async function connectDatabase(overrideUri) {
  let uri = overrideUri || env.MONGODB_URI;

  if (!uri && (env.USE_IN_MEMORY_DB || env.NODE_ENV !== 'production')) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('marketpulse');
    console.log('[DB] Started embedded MongoDB instance for local development');
  }

  if (!uri) {
    throw new Error('MONGODB_URI is required when USE_IN_MEMORY_DB is disabled.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Gracefully disconnects Mongoose and stops any embedded MongoMemoryServer.
 */
async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
