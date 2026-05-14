import 'dotenv/config';
import http from 'node:http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { configureSockets } from './sockets/index.js';
import { ensureUploadFolders } from './utils/storage.js';
import { getCorsOptions } from './utils/cors.js';

ensureUploadFolders();

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, {
  cors: getCorsOptions()
});

app.set('io', io);
configureSockets(io);

const port = Number(process.env.PORT || 5000);
server.listen(port, '0.0.0.0', () => {
  console.log(`ArsMessage backend listening on http://localhost:${port}`);
});
