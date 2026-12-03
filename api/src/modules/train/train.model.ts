import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface Train {
  _id: ObjectId;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: Date;
  arrivalTime: Date;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number; // Integer minor units (e.g., 60000 = 600.00 BDT)
    currency: "BDT";
  };
  capacity: number; // 1..100
  confirmedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection=db.collection<Train>('trains')