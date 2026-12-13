import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import {
  createBookingHandler,
  deleteBookingHandler,
  getBookingHandler,
  listAllBookingsHandler,
  listBookingsHandler,
  listTrainBookingsHandler,
  payBookingHandler,
} from "./booking.controller.ts"

export const bookingRouter = Router()

// Every booking is tied to the signed-in account. The service scopes reads,
// payment initiation, and deletes to `passengerUserId`.
bookingRouter.use(requireAuth)

bookingRouter.post("/", createBookingHandler)
bookingRouter.get("/", listBookingsHandler)
bookingRouter.get(
  "/train/:trainId",
  requireRole("operator", "admin"),
  listTrainBookingsHandler
)
// Staff ledger: every booking, newest first, no pagination. Must be declared
// before `/:bookingId` or Express would treat "all" as a booking id.
bookingRouter.get(
  "/all",
  requireRole("operator", "admin"),
  listAllBookingsHandler
)
bookingRouter.get("/:bookingId", getBookingHandler)
bookingRouter.post("/:bookingId/pay", payBookingHandler)
bookingRouter.delete("/:bookingId", deleteBookingHandler)
