import mongoose from 'mongoose';

let connected = false;
let connecting: Promise<void> | null = null;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isDbConnected() {
  return connected || mongoose.connection.readyState === 1;
}

export async function connectToDb(mongoUri: string) {
  if (connected) return;
  if (connecting) return connecting;

  mongoose.set('strictQuery', true);
  // Avoid hanging requests when DB is down.
  mongoose.set('bufferCommands', false);

  connecting = (async () => {
    let attempt = 0;
    // Keep retrying; Fly health checks expect the HTTP server to be up.
    // API routes will return 503 until the DB connects.
    // eslint-disable-next-line no-constant-condition
    while (true) {
      attempt += 1;
      try {
        await mongoose.connect(mongoUri, {
          autoIndex: true,
          serverSelectionTimeoutMS: 10_000,
        });
        connected = true;
        return;
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(`MongoDB connect failed (attempt ${attempt}). Retrying...`, e);
        const backoffMs = Math.min(30_000, 1_000 * Math.pow(2, Math.min(5, attempt - 1)));
        await sleep(backoffMs);
      }
    }
  })();

  return connecting;
}
