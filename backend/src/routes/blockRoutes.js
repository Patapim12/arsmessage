import { Router } from 'express';
import { addBlock, listBlocks, removeBlock } from '../controllers/blockController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', listBlocks);
router.post('/:userId', addBlock);
router.delete('/:userId', removeBlock);

export default router;
