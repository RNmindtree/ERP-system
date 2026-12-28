import {Router} from 'express';

import { logoutUser,loginUser ,registerUser, getAllUsers, changePassword, getMe, setRole} from '../controllers/user.controller.js';
import verifyJWT, { requireAdmin } from '../middlewares/auth.middleware.js';
const router = Router();

router.route('/').get(verifyJWT, requireAdmin, getAllUsers);
router.route('/me').get(verifyJWT, getMe);
// accounts are created by an admin from the Users page (no public sign-up)
router.route('/register').post(verifyJWT, requireAdmin, registerUser);
router.route('/login').post(loginUser);
// anyone can change their own password; only an admin can reset someone else's (checked in the controller)
router.route('/:id/password').patch(verifyJWT, changePassword);
router.route('/:id/role').patch(verifyJWT, requireAdmin, setRole);
router.route('/logout').post(logoutUser);
export default router;
