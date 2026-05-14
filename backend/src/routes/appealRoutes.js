import { Router } from 'express';
import { createAccountAppeal } from '../controllers/appealController.js';

const router = Router();
router.post('/', createAccountAppeal);

export default router;
