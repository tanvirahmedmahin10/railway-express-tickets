import type { Request, Response } from "express"
import type { Train } from "./train.model.ts"
import trainService from "./train.service.ts"

const getAllTranis=async(req:Request,res:Response)=>{
  const trains=await trainService.loadAllTrains()
    res.send({data:trains})
}
export default{
    getAllTranis
}