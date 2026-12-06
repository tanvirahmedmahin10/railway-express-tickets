import { Router } from "express";
import paymentController from "./payment.controller.ts";
import SSLCommerzPayment from 'sslcommerz-lts'
export const paymentRouter=Router()

paymentRouter.get('/',paymentController.getAllPayments)


paymentRouter.post('/init',(req,res)=>{
      // Booking/payment data sent by the client. Not used to build the
      // SSLCommerz payload yet — logged for the upcoming server-side work.
      console.log('Payment init payload:', req.body)
      const data = {
        total_amount: 100,
        currency: 'BDT',
        tran_id: 'REF123', // use unique tran_id for each api call
        success_url: 'http://localhost:3000/payment/success',
        fail_url: 'http://localhost:3000/payment/failure',
        cancel_url: 'http://localhost:3000/payment/cancel',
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
     const sslcz = new SSLCommerzPayment(process.env.SSLCOMMERZ_STORE_ID, process.env.SSLCOMMERZ_STORE_PASSWD, process.env.SSLCOMMERZ_IS_LIVE==='true')
     sslcz.init(data).then(apiResponse => {
        // Redirect the user to payment gateway
        let GatewayPageURL = apiResponse.GatewayPageURL
        res.send({
            success:true,
            url:GatewayPageURL})
        console.log('Redirecting to: ', GatewayPageURL)
    });
})