import { Router } from 'express';
import { addReaction, deleteMessage, editMessage, markRead, pinMessage, removeReaction } from '../controllers/messageController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.patch('/:messageId', editMessage);
router.delete('/:messageId', deleteMessage);
router.post('/:messageId/read', markRead);
router.post('/:messageId/reactions', addReaction);
router.delete('/:messageId/reactions/:reaction', removeReaction);
router.post('/:messageId/pin', pinMessage);

export default router;
