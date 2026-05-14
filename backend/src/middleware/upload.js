import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { uploadRoot, publicUploadPath } from '../utils/storage.js';
import { AppError } from '../utils/AppError.js';

const allowed = {
  avatar: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  media: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4'],
  voice: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4'],
  videoNote: ['video/mp4', 'video/webm', 'video/quicktime'],
  document: [
    'application/pdf', 'text/plain', 'application/zip', 'application/json', 'text/csv',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
};

function safeExtension(file) {
  const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  return ext || '.bin';
}

function makeStorage(folder) {
  return multer.diskStorage({
    destination: path.join(uploadRoot(), folder),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(10).toString('hex')}${safeExtension(file)}`)
  });
}

function normalizeMime(mime = '') {
  return String(mime).toLowerCase().split(';')[0].trim();
}

function mimeAllowed(mime, types) {
  const normalized = normalizeMime(mime);
  return types.includes(normalized) || types.some((type) => normalized.startsWith(`${type};`));
}

function upload(folder, types, maxSize) {
  return multer({
    storage: makeStorage(folder),
    limits: { fileSize: maxSize },
    fileFilter: (_req, file, cb) => {
      file.mimetype = normalizeMime(file.mimetype);
      if (!mimeAllowed(file.mimetype, types)) return cb(new AppError(`Unsupported file type: ${file.mimetype}`, 400, 'UNSUPPORTED_FILE'));
      cb(null, true);
    }
  });
}

export const avatarUpload = upload('avatars', allowed.avatar, 4 * 1024 * 1024);
export const mediaUpload = upload('media', allowed.media, 80 * 1024 * 1024);
export const voiceUpload = upload('voice', allowed.voice, 16 * 1024 * 1024);
export const videoNoteUpload = upload('video-notes', allowed.videoNote, 60 * 1024 * 1024);
export const documentUpload = upload('documents', allowed.document, 35 * 1024 * 1024);

export function uploadResponse(file, folder, type, extra = {}) {
  return {
    type,
    url: publicUploadPath(folder, file.filename),
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    ...extra
  };
}
