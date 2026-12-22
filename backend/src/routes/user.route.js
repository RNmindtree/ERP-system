import {Router} from 'express';

import { logoutUser,loginUser ,registerUser, getAllUsers} from '../controllers/user.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';
const router = Router();

router.route('/').get(verifyJWT, getAllUsers);
router.route('/register').post(registerUser);
router.route('/login').post(loginUser);
router.route('/logout').post(logoutUser);
export default router;