import "dotenv/config"
import { ObjectId } from "mongodb"

import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.ts"
import { normalizeUserRole } from "../domain/roles.ts"
import {
  FIXED_SEAT_LAYOUT,
  trainCollection,
  type TrainCreator,
  type TrainStatus,
} from "../modules/train/train.model.ts"
import { ensureTrainIndexes } from "../modules/train/train.service.ts"

interface DummyTrainSeed {
  name: string
  code: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fareBdt: number
  seatCapacity: number
  status: TrainStatus
}

const DUMMY_TRAINS: readonly DummyTrainSeed[] = [
  {
    name: "Suborna Express",
    code: "701",
    origin: "Chattogram",
    destination: "Dhaka",
    departureTime: "07:00",
    arrivalTime: "12:20",
    fareBdt: 650,
    seatCapacity: 96,
    status: "ACTIVE",
  },
  {
    name: "Suborna Express",
    code: "702",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "16:30",
    arrivalTime: "21:55",
    fareBdt: 650,
    seatCapacity: 96,
    status: "ACTIVE",
  },
  {
    name: "Sonar Bangla Express",
    code: "787",
    origin: "Chattogram",
    destination: "Dhaka",
    departureTime: "17:00",
    arrivalTime: "22:10",
    fareBdt: 720,
    seatCapacity: 100,
    status: "ACTIVE",
  },
  {
    name: "Sonar Bangla Express",
    code: "788",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "07:00",
    arrivalTime: "12:15",
    fareBdt: 720,
    seatCapacity: 100,
    status: "ACTIVE",
  },
  {
    name: "Turna Express",
    code: "741",
    origin: "Chattogram",
    destination: "Dhaka",
    departureTime: "23:00",
    arrivalTime: "05:10",
    fareBdt: 600,
    seatCapacity: 88,
    status: "ACTIVE",
  },
  {
    name: "Turna Express",
    code: "742",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "23:15",
    arrivalTime: "05:15",
    fareBdt: 600,
    seatCapacity: 88,
    status: "ACTIVE",
  },
  {
    name: "Mahanagar Provati",
    code: "704",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "07:45",
    arrivalTime: "14:00",
    fareBdt: 580,
    seatCapacity: 80,
    status: "ACTIVE",
  },
  {
    name: "Mahanagar Godhuli",
    code: "703",
    origin: "Chattogram",
    destination: "Dhaka",
    departureTime: "15:00",
    arrivalTime: "21:25",
    fareBdt: 580,
    seatCapacity: 80,
    status: "ACTIVE",
  },
  {
    name: "Cox's Bazar Express",
    code: "813",
    origin: "Cox's Bazar",
    destination: "Dhaka",
    departureTime: "12:30",
    arrivalTime: "21:00",
    fareBdt: 950,
    seatCapacity: 100,
    status: "ACTIVE",
  },
  {
    name: "Cox's Bazar Express",
    code: "814",
    origin: "Dhaka",
    destination: "Cox's Bazar",
    departureTime: "23:00",
    arrivalTime: "07:20",
    fareBdt: 950,
    seatCapacity: 100,
    status: "ACTIVE",
  },
  {
    name: "Parabat Express",
    code: "709",
    origin: "Dhaka",
    destination: "Sylhet",
    departureTime: "06:30",
    arrivalTime: "13:00",
    fareBdt: 480,
    seatCapacity: 84,
    status: "ACTIVE",
  },
  {
    name: "Parabat Express",
    code: "710",
    origin: "Sylhet",
    destination: "Dhaka",
    departureTime: "15:45",
    arrivalTime: "22:30",
    fareBdt: 480,
    seatCapacity: 84,
    status: "ACTIVE",
  },
  {
    name: "Upaban Express",
    code: "739",
    origin: "Dhaka",
    destination: "Sylhet",
    departureTime: "22:00",
    arrivalTime: "05:00",
    fareBdt: 500,
    seatCapacity: 72,
    status: "ACTIVE",
  },
  {
    name: "Kalni Express",
    code: "773",
    origin: "Dhaka",
    destination: "Sylhet",
    departureTime: "14:55",
    arrivalTime: "21:30",
    fareBdt: 450,
    seatCapacity: 64,
    status: "ACTIVE",
  },
  {
    name: "Silkcity Express",
    code: "753",
    origin: "Dhaka",
    destination: "Rajshahi",
    departureTime: "14:30",
    arrivalTime: "20:20",
    fareBdt: 490,
    seatCapacity: 80,
    status: "ACTIVE",
  },
  {
    name: "Padma Express",
    code: "759",
    origin: "Dhaka",
    destination: "Rajshahi",
    departureTime: "22:45",
    arrivalTime: "04:30",
    fareBdt: 510,
    seatCapacity: 76,
    status: "ACTIVE",
  },
  {
    name: "Banalata Express",
    code: "791",
    origin: "Dhaka",
    destination: "Rajshahi",
    departureTime: "13:30",
    arrivalTime: "18:15",
    fareBdt: 550,
    seatCapacity: 92,
    status: "ACTIVE",
  },
  {
    name: "Sundarban Express",
    code: "725",
    origin: "Khulna",
    destination: "Dhaka",
    departureTime: "21:45",
    arrivalTime: "05:10",
    fareBdt: 620,
    seatCapacity: 76,
    status: "ACTIVE",
  },
  {
    name: "Chitra Express",
    code: "764",
    origin: "Dhaka",
    destination: "Khulna",
    departureTime: "19:30",
    arrivalTime: "03:40",
    fareBdt: 640,
    seatCapacity: 68,
    status: "INACTIVE",
  },
  {
    name: "Paharika Express",
    code: "719",
    origin: "Chattogram",
    destination: "Sylhet",
    departureTime: "07:50",
    arrivalTime: "16:30",
    fareBdt: 560,
    seatCapacity: 60,
    status: "INACTIVE",
  },
]

async function resolveSeedCreator(): Promise<TrainCreator> {
  const adminUser = await db
    .collection("user")
    .findOne(
      { role: "admin" },
      { projection: { _id: 1, name: 1, email: 1, role: 1 } }
    )

  if (adminUser) {
    return {
      userId: String(adminUser._id),
      name: typeof adminUser.name === "string" ? adminUser.name : "Admin",
      email:
        typeof adminUser.email === "string"
          ? adminUser.email
          : "admin@railexpress.local",
      role: normalizeUserRole(adminUser.role),
    }
  }

  return {
    userId: "seed-admin",
    name: "System Seed",
    email: "seed@railexpress.local",
    role: "admin",
  }
}

async function main() {
  await connectToMongoDB()
  await ensureTrainIndexes()

  const creator = await resolveSeedCreator()
  const now = new Date()

  let inserted = 0
  let updated = 0

  for (const item of DUMMY_TRAINS) {
    const result = await trainCollection.updateOne(
      { code: item.code },
      {
        $set: {
          name: item.name,
          origin: item.origin,
          destination: item.destination,
          departureTime: item.departureTime,
          arrivalTime: item.arrivalTime,
          fareBdt: item.fareBdt,
          seatCapacity: item.seatCapacity,
          seatLayout: FIXED_SEAT_LAYOUT,
          status: item.status,
          updatedAt: now,
        },
        $setOnInsert: {
          _id: new ObjectId(),
          code: item.code,
          createdBy: creator,
          createdAt: now,
        },
      },
      { upsert: true }
    )

    if (result.upsertedCount > 0) {
      inserted += 1
    } else if (result.matchedCount > 0) {
      updated += 1
    }
  }

  const totalCount = await trainCollection.countDocuments()

  console.log(
    JSON.stringify({
      event: "TRAINS_SEEDED",
      seededRecords: DUMMY_TRAINS.length,
      inserted,
      updated,
      totalInCollection: totalCount,
      attributedTo: creator.email,
    })
  )
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed dummy trains:", error)
    process.exitCode = 1
  })
  .finally(disconnectFromMongoDB)
