import {Router} from 'express';

import { getContacts, getThread, sendMessage, getUnreadCount } from '../controllers/message.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';

const router = Router();

// every message route needs a logged-in user
router.use(verifyJWT);

router.route('/contacts').get(getContacts);
router.route('/with/:userId').get(getThread);
router.route('/send').post(sendMessage);
router.route('/unread').get(getUnreadCount);

export default router;
