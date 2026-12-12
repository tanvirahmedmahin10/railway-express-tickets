import type { Request, Response } from "express"
import { ObjectId } from "mongodb"

import { normalizeUserRole } from "../../domain/roles.ts"
import paymentService, { type PaymentActor } from "./payment.service.ts"

function readPaymentActor(res: Response): PaymentActor {
  const user = res.locals.user as
    | { id?: unknown; role?: unknown }
    | undefined

  return {
    id: typeof user?.id === "string" ? user.id : String(user?.id ?? ""),
    role: normalizeUserRole(user?.role),
  }
}

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments()
  res.send({ data: payments })
}

const initiatePayment = async (req: Request, res: Response) => {
  const bookingId =
    typeof req.body?.bookingId === "string" ? req.body.bookingId : ""

  if (!ObjectId.isValid(bookingId)) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Booking id must be a valid ObjectId.",
      },
    })
    return
  }

  const result = await paymentService.initiatePayment(
    bookingId,
    readPaymentActor(res)
  )

  if (!result) {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "No booking exists with that id.",
      },
    })
    return
  }

  res.send({ success: true, url: result.gatewayUrl })
}

/** SSLCommerz POSTs here; redirect the browser to the client result page. */
const handlePaymentSuccess = async (req: Request, res: Response) => {
  const tranId = typeof req.body?.tran_id === "string" ? req.body.tran_id : ""
  const valId = typeof req.body?.val_id === "string" ? req.body.val_id : ""

  const { paid } = await paymentService.confirmPayment(tranId, valId)
  const clientUrl = (
    process.env.CLIENT_HOST_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "")

  if (paid) {
    res.redirect(
      303,
      `${clientUrl}/payment/success?tranId=${encodeURIComponent(tranId)}`
    )
    return
  }

  res.redirect(
    303,
    tranId
      ? `${clientUrl}/payment/failure?tranId=${encodeURIComponent(tranId)}`
      : `${clientUrl}/payment/failure`
  )
}

/** SSLCommerz POSTs here when gateway payment fails. */
const handlePaymentFailure = async (req: Request, res: Response) => {
  const tranId = typeof req.body?.tran_id === "string" ? req.body.tran_id : ""

  await paymentService.markPaymentFailed(tranId)

  const clientUrl = (
    process.env.CLIENT_HOST_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "")

  res.redirect(
    303,
    tranId
      ? `${clientUrl}/payment/failure?tranId=${encodeURIComponent(tranId)}`
      : `${clientUrl}/payment/failure`
  )
}

/** SSLCommerz POSTs here when the user cancels at the gateway. */
const handlePaymentCancel = async (req: Request, res: Response) => {
  const tranId = typeof req.body?.tran_id === "string" ? req.body.tran_id : ""

  await paymentService.markPaymentCancelled(tranId)

  const clientUrl = (
    process.env.CLIENT_HOST_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "")

  res.redirect(
    303,
    tranId
      ? `${clientUrl}/payment/cancel?tranId=${encodeURIComponent(tranId)}`
      : `${clientUrl}/payment/cancel`
  )
}

/** SSLCommerz async server-to-server IPN webhook (idempotent with `/success`). */
const handlePaymentIpn = async (req: Request, res: Response) => {
  const tranId = typeof req.body?.tran_id === "string" ? req.body.tran_id : ""
  const valId = typeof req.body?.val_id === "string" ? req.body.val_id : ""

  if (!tranId || !valId) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Both tran_id and val_id are required.",
      },
    })
    return
  }

  const { paid } = await paymentService.confirmPayment(tranId, valId)
  res.status(200).json({ data: { tranId, paid } })
}

export default {
  getAllPayments,
  initiatePayment,
  handlePaymentSuccess,
  handlePaymentFailure,
  handlePaymentCancel,
  handlePaymentIpn,
}
