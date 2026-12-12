import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import paymentController from "./payment.controller.ts"

export const paymentRouter = Router()

// Payment documents carry gateway transaction ids, validation ids, and amounts,
// so the raw list is admin-only.
paymentRouter.get(
  "/",
  requireAuth,
  requireRole("admin"),
  paymentController.getAllPayments
)

// Starting a checkout requires a signed-in account. Passengers may only start
// payment for their own booking; ownership is checked in the service.
paymentRouter.post("/init", requireAuth, paymentController.initiatePayment)
paymentRouter.post("/success", paymentController.handlePaymentSuccess)
paymentRouter.post("/failure", paymentController.handlePaymentFailure)
paymentRouter.post("/cancel", paymentController.handlePaymentCancel)
paymentRouter.post("/ipn", paymentController.handlePaymentIpn)
