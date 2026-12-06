import "dotenv/config"

import { connectToMongoDB, disconnectFromMongoDB } from "../config/db.ts"
import { ensureTrainIndexes } from "../modules/train/train.service.ts"
import { ensureBookingIndexes } from "../modules/bookings/booking.service.ts"

/**
 * Creates the indexes the train and booking modules rely on:
 * - `uniq_train_code` makes duplicate codes fail with E11000 (409).
 * - `creator_created` serves the operator "only my trains" list.
 * - `passenger_created` serves the passenger booking history.
 * - `status_created` supports status-filtered booking lists.
 *
 *   npm run init-indexes
 */
async function main() {
  await connectToMongoDB()
  await Promise.all([ensureTrainIndexes(), ensureBookingIndexes()])

  console.log(
    JSON.stringify({
      event: "INDEXES_READY",
      collections: ["trains", "bookings"],
    })
  )
}

main().finally(disconnectFromMongoDB)
