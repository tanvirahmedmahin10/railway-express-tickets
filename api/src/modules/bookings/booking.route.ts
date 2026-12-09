import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import {
  createBookingHandler,
  deleteBookingHandler,
  getBookingHandler,
  listBookingsHandler,
  listTrainBookingsHandler,
  payBookingHandler,
} from "./booking.controller.ts"
import { bookingCollection } from "./booking.model.ts"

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
bookingRouter.get('/agg',async(req,res)=>{
  // const pipeline=[
  //   // {
  //   //   $match:{
  //   //     status:'UNPAID'
  //   //   }
  //   // },
  //   {
  //  $sort:{
  //   createdAt:-1,
  //  }
  //   },
  //   {
  //     $project:{
  //     status:1,
  //     quantity:1,
  //     createdAt:1
  //   }
  // },
  // // {
  // //   $limit:2
  // // }
  // ]
  // const pipeline=[
  //   {
  //     $group:{
  //       _id:'$status',
  //       totalBookings:{
  //         $sum:1
  //       }
  //     }
  //   }
  // ]
  const pipeline=[
    {
      $lookup:{
        from:'user',
        localField:'passengerUserId',
        foreignField:'_id',
        as:'user'
      }
    },
    {
      $unwind:'$user'
    },
    {
  $lookup: {
    from: "trains",
    localField: "train.trainId",
    foreignField: "_id",
    as: "train_info"
  }
},
{
      $unwind:'$train_info'
    },

    {
      $project:{
    _id: 1,
    passengerUserId: 1,
    channel: 1,
    status: 1,
    customer: 1,
    travelDate: 1,
    seatNumbers: 1,
    seatCount: 1,
    passengers: 1,
    pricing: 1,
    createdAt: 1,
    updatedAt: 1,
    userName: "$user.name",
    trainName:'$train_info.name'
    }
  }
  ]
  const result=await bookingCollection.aggregate(pipeline).toArray()
  res.send(result)
})
bookingRouter.get("/:bookingId", getBookingHandler)
bookingRouter.post("/:bookingId/pay", payBookingHandler)
bookingRouter.delete("/:bookingId", deleteBookingHandler)
