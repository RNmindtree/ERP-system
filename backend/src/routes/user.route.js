import {Router} from 'express';

import { logoutUser,loginUser ,registerUser, getAllUsers, changePassword} from '../controllers/user.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';
const router = Router();

router.route('/').get(verifyJWT, getAllUsers);
// accounts are created by a logged-in user from the Users page (no public sign-up)
router.route('/register').post(verifyJWT, registerUser);
router.route('/login').post(loginUser);
router.route('/:id/password').patch(verifyJWT, changePassword);
router.route('/logout').post(logoutUser);
export default router;