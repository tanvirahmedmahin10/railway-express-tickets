import { randomBytes } from "node:crypto";
import { Router } from "express";
import { ObjectId } from "mongodb";
import paymentController from "./payment.controller.ts";
import SSLCommerzPayment from 'sslcommerz-lts'
import { bookingCollection } from "../bookings/booking.model.ts";
import { DEFAULT_FALLBACK_UNIT_FARE_BDT } from "../bookings/booking.service.ts";
export const paymentRouter=Router()

paymentRouter.get('/',paymentController.getAllPayments)

const getSSLCz=()=>{
   const sslcz = new SSLCommerzPayment(process.env.SSLCOMMERZ_STORE_ID, process.env.SSLCOMMERZ_STORE_PASSWD, process.env.SSLCOMMERZ_IS_LIVE==='true')
   return sslcz
}

paymentRouter.post('/init',async (req,res)=>{
      const bookingId = typeof req.body?.bookingId === 'string' ? req.body.bookingId : ''

      if (!ObjectId.isValid(bookingId)) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'Booking id must be a valid ObjectId.' },
        })
        return
      }

      const booking = await bookingCollection.findOne({ _id: new ObjectId(bookingId) })

      if (!booking) {
        res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'No booking exists with that id.' },
        })
        return
      }

      // Amount always comes from the saved booking, never from the client.
      const totalAmount = booking.pricing.totalFareBdt
        ?? booking.seatCount * DEFAULT_FALLBACK_UNIT_FARE_BDT

      // Unique per call and tied to the train: BRX-<train suffix>-<time><random>.
      const tranId = `BRX-${booking.train.trainId.toHexString().slice(-8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString('hex').toUpperCase()}`

      const data = {
        total_amount: totalAmount,
        currency: 'BDT',
        tran_id: tranId,
        success_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/success`,
        fail_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/failure`,
        cancel_url: `${process.env.SERVER_HOST_URL}/api/v1/payments/cancel`,
        ipn_url: 'http://localhost:3000/payment/ipn',
        shipping_method: 'Courier',
        product_name: 'Computer.',
        product_category: 'Electronic',
        product_profile: 'general',
        cus_name: 'Customer Name',
        cus_email: 'customer@example.com',
        cus_add1: 'Dhaka',
        cus_add2: 'Dhaka',
        cus_city: 'Dhaka',
        cus_state: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        cus_phone: '01711111111',
        cus_fax: '01711111111',
        ship_name: 'Customer Name',
        ship_add1: 'Dhaka',
        ship_add2: 'Dhaka',
        ship_city: 'Dhaka',
        ship_state: 'Dhaka',
        ship_postcode: 1000,
        ship_country: 'Bangladesh',
    };
    
     const apiResponse = await getSSLCz().init(data)

     // Remember the gateway transaction id so the callback can find this booking.
     await bookingCollection.updateOne(
       { _id: booking._id },
       { $set: { tranId, updatedAt: new Date() } }
     )

     // Redirect the user to payment gateway
     res.send({
        success:true,
        url:apiResponse.GatewayPageURL})
     console.log('Redirecting to: ', apiResponse.GatewayPageURL)
})
paymentRouter.post('/success',async(req,res)=>{
 const {tran_id,val_id}=req.body
 const validationData={
  val_id
 }
 const validationResponse=await getSSLCz().validate(validationData)
 console.log('after validation',validationResponse);

 const isValid=validationResponse.status==='VALID'||validationResponse.status==='VALIDATED'

 // Only a validated transaction may mark the booking as paid.
 const updateResult=isValid&&typeof tran_id==='string'&&tran_id
  ? await bookingCollection.updateOne(
      { tranId: tran_id },
      { $set: { status: 'PAID', updatedAt: new Date() } }
    )
  : null

 if(updateResult&&updateResult.matchedCount>0){
  res.redirect(303, `${process.env.CLIENT_HOST_URL}/payment/success?tranId=${encodeURIComponent(tran_id)}`)
  return
 }

 res.redirect(303, `${process.env.CLIENT_HOST_URL}/payment/failure`)
})