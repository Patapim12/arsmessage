import fs from 'node:fs';
import path from 'node:path';

export function uploadRoot() {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'src/uploads');
}

export function ensureUploadFolders() {
  for (const dir of ['avatars', 'media', 'voice', 'video-notes', 'documents']) {
    fs.mkdirSync(path.join(uploadRoot(), dir), { recursive: true });
  }
}

export function publicUploadPath(folder, filename) {
  return `/uploads/${folder}/${filename}`;
}
