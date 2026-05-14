import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import privacyRoutes from './routes/privacyRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import blockRoutes from './routes/blockRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import appealRoutes from './routes/appealRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { uploadRoot } from './utils/storage.js';
import { getCorsOptions } from './utils/cors.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors(getCorsOptions()));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan('dev'));
  app.use('/uploads', express.static(uploadRoot(), { maxAge: '1d' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'ArsMessage', storage: path.basename(uploadRoot()) }));
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/privacy', privacyRoutes);
  app.use('/api/chats', chatRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/contacts', contactRoutes);
  app.use('/api/blocks', blockRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/appeals', appealRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
