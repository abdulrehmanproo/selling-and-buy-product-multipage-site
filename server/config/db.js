import mongoose from 'mongoose';
import net from 'net';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServerInstance = null;

/**
 * Check if a host:port TCP connection is reachable within a given timeout
 */
const checkMongoReachable = (host, port, timeoutMs = 600) => {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let isConnected = false;

    socket.setTimeout(timeoutMs);

    socket.on('connect', () => {
      isConnected = true;
      socket.destroy();
      resolve(true);
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });

    socket.connect(port, host);
  });
};

/**
 * Connect to MongoDB database using Mongoose.
 * Attempts connection via process.env.MONGO_URI first.
 * If local/remote MongoDB is unavailable, gracefully falls back to MongoMemoryServer
 * so APIs and database seeding run zero-config in dev environments.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/luxemobile';

  // Extract host & port from connection string for fast TCP healthcheck
  let host = '127.0.0.1';
  let port = 27017;
  try {
    const match = connStr.match(/mongodb:\/\/(?:[^:]+:[^@]+@)?([^:\/]+):?(\d+)?/);
    if (match) {
      if (match[1]) host = match[1];
      if (match[2]) port = parseInt(match[2], 10);
    }
  } catch (e) {
    // default
  }

  const isReachable = await checkMongoReachable(host, port);

  if (isReachable) {
    try {
      const conn = await mongoose.connect(connStr);
      console.log(`[Database] MongoDB Connected to host: ${conn.connection.host}`);
      return conn;
    } catch (err) {
      console.warn(`[Database Warning] Connection failed (${err.message}). Using MongoMemoryServer...`);
    }
  } else {
    console.log(`[Database Info] Primary MongoDB at ${host}:${port} not reachable. Initializing MongoMemoryServer...`);
  }

  // Fallback to MongoMemoryServer
  try {
    if (!mongoMemoryServerInstance) {
      mongoMemoryServerInstance = await MongoMemoryServer.create();
    }
    const uri = mongoMemoryServerInstance.getUri();
    const conn = await mongoose.connect(uri);
    console.log(`[Database] In-Memory MongoDB Connected at: ${uri}`);
    return conn;
  } catch (memErr) {
    console.error(`[Database Error] Failed to connect to MongoMemoryServer: ${memErr.message}`);
    process.exit(1);
  }
};

export default connectDB;
