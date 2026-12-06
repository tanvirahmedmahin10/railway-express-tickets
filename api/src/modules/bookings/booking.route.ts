import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import {
  createBookingHandler,
  getBookingHandler,
  listBookingsHandler,
} from "./booking.controller.ts"

export const bookingRouter = Router()

// Every booking is tied to the signed-in account. The service scopes reads to
// `passengerUserId`, so one passenger can never inspect another's booking.
bookingRouter.use(requireAuth)

bookingRouter.post("/", createBookingHandler)
bookingRouter.get("/", listBookingsHandler)
bookingRouter.get("/:bookingId", getBookingHandler)
