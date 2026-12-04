import "dotenv/config"

import { connectToMongoDB, disconnectFromMongoDB } from "../config/db.ts"
import { ensureTrainIndexes } from "../modules/train/train.service.ts"

/**
 * Creates the indexes the train module relies on:
 * - `uniq_train_code` makes duplicate codes fail with E11000 (409).
 * - `creator_created` serves the operator "only my trains" list.
 *
 *   npm run init-indexes
 */
async function main() {
  await connectToMongoDB()
  await ensureTrainIndexes()

  console.log(
    JSON.stringify({
      event: "INDEXES_READY",
      collections: ["trains"],
    })
  )
}

main().finally(disconnectFromMongoDB)
