import http from 'node:http';
import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { initializeSockets } from './sockets/index.js';

async function startServer() {
  await connectDatabase();

  const httpServer = http.createServer(app);
  initializeSockets(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`Ordo server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
