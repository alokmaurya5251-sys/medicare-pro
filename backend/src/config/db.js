import mongoose from 'mongoose';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import net from 'net';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isPortOpen = (port, host = '127.0.0.1') =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.on('connect', () => {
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

const startLocalMongodIfNeeded = async () => {
  const alreadyOpen = await isPortOpen(27017);
  if (alreadyOpen) return;

  const dbPath = path.resolve(__dirname, '../../.mongodb-data');
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(dbPath, { recursive: true });
  }

  const mongodBin = fs.existsSync('/opt/homebrew/bin/mongod')
    ? '/opt/homebrew/bin/mongod'
    : 'mongod';

  console.log(`Starting local MongoDB automatically at ${dbPath}...`);
  const child = spawn(mongodBin, ['--dbpath', dbPath, '--port', '27017'], {
    stdio: 'ignore',
    detached: true,
  });
  child.unref();

  for (let i = 0; i < 20; i++) {
    const ready = await isPortOpen(27017);
    if (ready) {
      console.log('Local MongoDB is ready on port 27017');
      return;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
};

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/medicare_db';
    if (uri.includes('127.0.0.1:27017') || uri.includes('localhost:27017')) {
      await startLocalMongodIfNeeded();
    }
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
