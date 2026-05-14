import { Router } from 'express';
import { addChannelAdmin, addChatMembers, createChannelChat, createGroupChat, createPrivateChat, getChat, getOfficialChat, listChats, removeChannelAdmin, removeChatMember, updateChannelSettings, updateChat } from '../controllers/chatController.js';
import { getMessages, sendMessage } from '../controllers/messageController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', listChats);
router.get('/official/me', getOfficialChat);
router.post('/private', createPrivateChat);
router.post('/group', createGroupChat);
router.post('/channel', createChannelChat);
router.get('/:chatId', getChat);
router.patch('/:chatId', updateChat);
router.get('/:chatId/settings', getChat);
router.patch('/:chatId/settings', updateChannelSettings);
router.post('/:chatId/admins', addChannelAdmin);
router.delete('/:chatId/admins/:userId', removeChannelAdmin);
router.post('/:chatId/members', addChatMembers);
router.delete('/:chatId/members/:userId', removeChatMember);
router.get('/:chatId/messages', getMessages);
router.post('/:chatId/messages', sendMessage);

export default router;
