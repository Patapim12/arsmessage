import { Router } from 'express';
import { getUser, removeAvatar, searchUsers, updateMe, uploadAvatar } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';
import { avatarUpload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth);
router.get('/search', searchUsers);
router.get('/:id', getUser);
router.patch('/me', updateMe);
router.post('/me/avatar', avatarUpload.single('file'), uploadAvatar);
router.delete('/me/avatar', removeAvatar);

export default router;
