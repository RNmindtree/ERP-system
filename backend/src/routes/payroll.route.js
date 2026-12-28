import { Router } from "express";

import { getPayroll, savePayslip, getPayslipPdf, sendPayslips } from "../controllers/payroll.controller.js";
import verifyJWT from "../middlewares/auth.middleware.js";

const router = Router();

// every payroll route needs a logged-in user
// TODO: limit to admins once user roles exist
router.use(verifyJWT);

router.route("/").get(getPayroll);
router.route("/pdf/:id").get(getPayslipPdf);
router.route("/send").post(sendPayslips);
router.route("/:userId/:month").put(savePayslip);

export default router;
