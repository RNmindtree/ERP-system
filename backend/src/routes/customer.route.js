import {Router} from 'express';

import { createCustomer, getCustomers, getCustomer, updateCustomer, getCustomerStats, getCustomerTimeline } from '../controllers/customer.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';

const router = Router();

// every customer route needs a logged-in user
router.use(verifyJWT);

router.route('/create').post(createCustomer);
router.route('/getCustomers').get(getCustomers);
router.route('/getCustomer/:id').get(getCustomer);
router.route('/update/:id').patch(updateCustomer);
router.route('/stats').get(getCustomerStats);
router.route('/timeline/:id').get(getCustomerTimeline);

export default router;
