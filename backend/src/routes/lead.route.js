import {Router} from 'express';

import { createLead, getLeads, updateLead, convertLead } from '../controllers/lead.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';

const router = Router();

// every lead route needs a logged-in user
router.use(verifyJWT);

router.route('/create').post(createLead);
router.route('/getLeads').get(getLeads);
router.route('/update/:id').patch(updateLead);
router.route('/convert/:id').post(convertLead);

export default router;
