import { Router } from 'express';
import { addContact, listContacts, removeContact } from '../controllers/contactController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', listContacts);
router.post('/:userId', addContact);
router.delete('/:userId', removeContact);

export default router;
