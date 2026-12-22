import {Router} from 'express';

import { createPayment, getPayments, getAttachment } from '../controllers/payment.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';
import { uploadAttachment } from '../middlewares/upload.middleware.js';

const router = Router();

// every payment route needs a logged-in user
router.use(verifyJWT);

router.route('/create').post(uploadAttachment, createPayment);
router.route('/getPayments').get(getPayments);
router.route('/attachment/:id').get(getAttachment);

export default router;
