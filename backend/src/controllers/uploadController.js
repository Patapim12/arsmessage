import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { uploadResponse } from '../middleware/upload.js';

function mediaType(mime) {
  if (mime.startsWith('image/')) return 'IMAGE';
  if (mime.startsWith('video/')) return 'VIDEO';
  if (mime.startsWith('audio/')) return 'AUDIO';
  return 'DOCUMENT';
}

export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('File is required');
  res.status(201).json({ attachment: uploadResponse(req.file, 'media', mediaType(req.file.mimetype)) });
});

export const uploadVoice = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Voice file is required');
  res.status(201).json({ attachment: uploadResponse(req.file, 'voice', 'VOICE', { duration: Number(req.body.duration || 0), waveform: req.body.waveform || null }) });
});

export const uploadVideoNote = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Video note file is required');
  res.status(201).json({ attachment: uploadResponse(req.file, 'video-notes', 'VIDEO_NOTE', { duration: Number(req.body.duration || 0) }) });
});

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Document file is required');
  res.status(201).json({ attachment: uploadResponse(req.file, 'documents', 'DOCUMENT') });
});
