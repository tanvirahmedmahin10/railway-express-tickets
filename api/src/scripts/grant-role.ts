import "dotenv/config"

import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.ts"
import { isUserRole, USER_ROLES } from "../domain/roles.ts"

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Bootstrap and recovery helper for staff roles.
 *
 * Role changes go through `/api/v1/admin/users/:id/role`, which requires an
 * admin session. This script is how the first admin is provisioned
 * (FR-AUTH-04 / A4) and how access is restored if the last admin is demoted.
 *
 *   npm run grant-role -- someone@example.com admin
 */
async function main() {
  const [email, role] = process.argv.slice(2)

  if (!email || !isUserRole(role)) {
    console.error(
      `Usage: npm run grant-role -- <email> <${USER_ROLES.join("|")}>`
    )
    process.exitCode = 1
    return
  }

  await connectToMongoDB()

  const user = await db.collection("user").findOneAndUpdate(
    { email: { $regex: `^${escapeRegExp(email)}$`, $options: "i" } },
    { $set: { role, updatedAt: new Date() } },
    {
      returnDocument: "after",
      projection: { email: 1, name: 1, role: 1 },
    }
  )

  if (!user) {
    console.error(
      JSON.stringify({
        event: "ROLE_GRANT_FAILED",
        email,
        reason: "No account exists with that email.",
      })
    )
    process.exitCode = 1
    return
  }

  console.log(
    JSON.stringify({
      event: "ROLE_GRANTED",
      email: user.email,
      name: user.name,
      role: user.role,
    })
  )
}

main().finally(disconnectFromMongoDB)
