import { Router } from "express"

import paymentController from "./payment.controller.ts"

export const paymentRouter = Router()

paymentRouter.get("/", paymentController.getAllPayments)
paymentRouter.post("/init", paymentController.initiatePayment)
paymentRouter.post("/success", paymentController.handlePaymentSuccess)
paymentRouter.post("/failure", paymentController.handlePaymentFailure)
paymentRouter.post("/cancel", paymentController.handlePaymentCancel)
paymentRouter.post("/ipn", paymentController.handlePaymentIpn)
