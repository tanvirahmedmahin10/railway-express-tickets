import { Router } from "express"
import { trainRouter } from "../modules/train/train.route.ts"
import { availabilityRouter } from "../modules/availability/availability.route.ts"
import { paymentRouter } from "../modules/payment/payment.route.ts"
import { adminUserRouter } from "../modules/admin/admin-user.route.ts"

const router = Router()

// Trains are staff-managed master data: operators see their own records and
// admins see the whole fleet. There is no public train registry endpoint.
router.use("/admin/trains", trainRouter)
router.use("/availability", availabilityRouter)
router.use("/payments", paymentRouter)
router.use("/admin/users", adminUserRouter)

export default router
