import { Router } from "express"
import { publicTrainRouter, trainRouter } from "../modules/train/train.route.ts"
import { availabilityRouter } from "../modules/availability/availability.route.ts"
import { paymentRouter } from "../modules/payment/payment.route.ts"
import { adminUserRouter } from "../modules/admin/admin-user.route.ts"
import { bookingRouter } from "../modules/bookings/booking.route.ts"
import { chatRouter } from "../modules/chat/chat.routes.ts"

const router = Router()

// Public read-only train listing for search/discovery; staff mutations stay
// behind `/admin/trains`.
router.use("/trains", publicTrainRouter)
router.use("/admin/trains", trainRouter)
router.use("/availability", availabilityRouter)
router.use("/payments", paymentRouter)
// Admin console: `/admin/dashboard`, `/admin/users`, `/admin/users/:id/role`.
// More specific `/admin/trains` is mounted above, so it still wins.
router.use("/admin", adminUserRouter)
router.use("/bookings", bookingRouter)
router.use('/chats',chatRouter)
export default router
