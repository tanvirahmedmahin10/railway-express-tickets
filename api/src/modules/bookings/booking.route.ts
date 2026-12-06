import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import {
  createBookingHandler,
  deleteBookingHandler,
  getBookingHandler,
  listBookingsHandler,
  payBookingHandler,
} from "./booking.controller.ts"

export const bookingRouter = Router()

// Every booking is tied to the signed-in account. The service scopes reads,
// payment initiation, and deletes to `passengerUserId`.
bookingRouter.use(requireAuth)

bookingRouter.post("/", createBookingHandler)
bookingRouter.get("/", listBookingsHandler)
bookingRouter.get("/:bookingId", getBookingHandler)
bookingRouter.post("/:bookingId/pay", payBookingHandler)
bookingRouter.delete("/:bookingId", deleteBookingHandler)
