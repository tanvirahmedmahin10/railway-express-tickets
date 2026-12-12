import { randomBytes } from "node:crypto"
import { ObjectId } from "mongodb"
import SSLCommerzPayment from "sslcommerz-lts"

import type { UserRole } from "../../domain/roles.ts"
import { bookingCollection } from "../bookings/booking.model.ts"
import { DEFAULT_FALLBACK_UNIT_FARE_BDT } from "../bookings/booking.service.ts"
import { paymentCollection } from "./payment.model.ts"

/** Authenticated account starting the payment session. */
export interface PaymentActor {
  id: string
  role: UserRole
}

const getSSLCz = () => {
  const sslcz = new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASSWD,
    process.env.SSLCOMMERZ_IS_LIVE === "true"
  )
  return sslcz
}

const loadAllPayments = async () => {
  const cursor = paymentCollection.find()
  const result = await cursor.toArray()
  return result
}

/** Opens an SSLCommerz session for a saved booking and returns its checkout URL. */
const initiatePayment = async (bookingId: string, actor: PaymentActor) => {
  const booking = await bookingCollection.findOne({ _id: new ObjectId(bookingId) })

  if (!booking) {
    return null
  }

  // Passengers may only start payment for a booking they own. Returning null
  // keeps the 404 response identical to a missing booking, so booking ids of
  // other users cannot be probed. Staff may start payment for any booking.
  if (
    actor.role === "passenger" &&
    String(booking.passengerUserId) !== actor.id
  ) {
    return null
  }

  // Amount always comes from the saved booking, never from the client.
  const totalAmount =
    booking.pricing.totalFareBdt ?? booking.seatCount * DEFAULT_FALLBACK_UNIT_FARE_BDT

  // Unique per call and tied to the train: BRX-<train suffix>-<time><random>.
  const tranId = `BRX-${booking.train.trainId.toHexString().slice(-8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}`

  const data = {
    total_amount: totalAmount,
    currency: "BDT",
    tran_id: tranId,
    success_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/success`,
    fail_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/failure`,
    cancel_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/cancel`,
    ipn_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/ipn`,
    shipping_method: "NO",
    product_name: `${booking.train.trainName} (${booking.train.trainCode})`,
    product_category: "Railway Ticket",
    product_profile: "non-physical-goods",
    cus_name: booking.customer.name || "Passenger",
    cus_email: booking.customer.email || "passenger@railexpress.demo",
    cus_add1: booking.train.origin || "Dhaka",
    cus_add2: booking.train.destination || "Dhaka",
    cus_city: booking.train.origin || "Dhaka",
    cus_state: booking.train.origin || "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: "01711111111",
    cus_fax: "01711111111",
    ship_name: booking.customer.name || "Passenger",
    ship_add1: booking.train.origin || "Dhaka",
    ship_add2: booking.train.destination || "Dhaka",
    ship_city: booking.train.origin || "Dhaka",
    ship_state: booking.train.origin || "Dhaka",
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  }

  const apiResponse = await getSSLCz().init(data)

  // Remember the gateway transaction id so the callback can find this booking.
  await bookingCollection.updateOne(
    { _id: booking._id },
    { $set: { tranId, updatedAt: new Date() } }
  )

  return { gatewayUrl: apiResponse.GatewayPageURL, tranId }
}

/**
 * Validates a gateway callback (used by both `/success` and `/ipn`) and marks
 * the booking `PAID` idempotently. Returns `paid: false` if validation fails,
 * the amount/tranId mismatches, or no booking carries `tranId`.
 */
const confirmPayment = async (tranId: string, valId: string) => {
  if (!tranId || !valId) {
    return { paid: false, tranId }
  }

  const booking = await bookingCollection.findOne({ tranId })

  if (!booking) {
    return { paid: false, tranId }
  }

  // Idempotent exit if `/success` and `/ipn` both arrive for the same payment.
  if (booking.status === "PAID") {
    return { paid: true, tranId }
  }

  const validationResponse = await getSSLCz().validate({ val_id: valId })
  const expectedAmount =
    booking.pricing.totalFareBdt ??
    booking.seatCount * DEFAULT_FALLBACK_UNIT_FARE_BDT

  const isValid =
    (validationResponse.status === "VALID" ||
      validationResponse.status === "VALIDATED") &&
    validationResponse.tran_id === tranId &&
    validationResponse.currency === "BDT" &&
    Math.round(Number(validationResponse.amount)) === expectedAmount

  if (!isValid) {
    return { paid: false, tranId }
  }

  const updateResult = await bookingCollection.updateOne(
    { _id: booking._id, status: "UNPAID" },
    { $set: { status: "PAID", updatedAt: new Date() } }
  )

  return {
    paid: updateResult.matchedCount > 0,
    tranId,
  }
}

/** Transitions an UNPAID booking to FAILED without ever overwriting PAID. */
const markPaymentFailed = async (tranId: string) => {
  if (!tranId) {
    return { updated: false, tranId }
  }

  const result = await bookingCollection.updateOne(
    { tranId, status: "UNPAID" },
    { $set: { status: "FAILED", updatedAt: new Date() } }
  )

  return { updated: result.modifiedCount > 0, tranId }
}

/** Transitions an UNPAID booking to CANCELLED without ever overwriting PAID. */
const markPaymentCancelled = async (tranId: string) => {
  if (!tranId) {
    return { updated: false, tranId }
  }

  const result = await bookingCollection.updateOne(
    { tranId, status: "UNPAID" },
    { $set: { status: "CANCELLED", updatedAt: new Date() } }
  )

  return { updated: result.modifiedCount > 0, tranId }
}

export default {
  loadAllPayments,
  initiatePayment,
  confirmPayment,
  markPaymentFailed,
  markPaymentCancelled,
}
