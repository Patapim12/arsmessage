import { Router } from 'express';
import { uploadDocument, uploadMedia, uploadVideoNote, uploadVoice } from '../controllers/uploadController.js';
import { requireAuth } from '../middleware/auth.js';
import { documentUpload, mediaUpload, videoNoteUpload, voiceUpload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth);
router.post('/media', mediaUpload.single('file'), uploadMedia);
router.post('/voice', voiceUpload.single('file'), uploadVoice);
router.post('/video-note', videoNoteUpload.single('file'), uploadVideoNote);
router.post('/document', documentUpload.single('file'), uploadDocument);

export default router;
