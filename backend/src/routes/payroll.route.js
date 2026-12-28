import { Router } from "express";

import { getPayroll, savePayslip, getPayslipPdf, sendPayslips } from "../controllers/payroll.controller.js";
import verifyJWT, { requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// payroll is for admins only
router.use(verifyJWT, requireAdmin);

router.route("/").get(getPayroll);
router.route("/pdf/:id").get(getPayslipPdf);
router.route("/send").post(sendPayslips);
router.route("/:userId/:month").put(savePayslip);

export default router;
