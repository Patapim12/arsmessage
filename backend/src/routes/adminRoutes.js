import { Router } from 'express';
import { banUser, getAdminStats, listAdminChats, listAdminUsers, restoreChat, restoreUser, sendOfficialAdminMessage, softDeleteChat, softDeleteUser, unbanUser } from '../controllers/adminController.js';
import { listAccountAppeals, updateAccountAppeal } from '../controllers/appealController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/stats', getAdminStats);
router.get('/users', listAdminUsers);
router.delete('/users/:userId', softDeleteUser);
router.post('/users/:userId/restore', restoreUser);
router.post('/users/:userId/ban', banUser);
router.post('/users/:userId/unban', unbanUser);
router.get('/chats', listAdminChats);
router.delete('/chats/:chatId', softDeleteChat);
router.post('/chats/:chatId/restore', restoreChat);
router.post('/official-messages', sendOfficialAdminMessage);
router.get('/appeals', listAccountAppeals);
router.patch('/appeals/:appealId', updateAccountAppeal);

export default router;
