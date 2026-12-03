import { ObjectId } from "mongodb";
import { trainCollection, type Train } from "./train.model.ts";
import type { Request, Response } from "express";

const loadAllTrains=async():Promise<Train[]>=>{
  const cursor=trainCollection.find()
    return cursor.toArray()
}
export default {
    loadAllTrains
}
