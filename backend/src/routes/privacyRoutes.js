import { Router } from 'express';
import { getPrivacy, updatePrivacy } from '../controllers/privacyController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', getPrivacy);
router.patch('/', updatePrivacy);

export default router;
