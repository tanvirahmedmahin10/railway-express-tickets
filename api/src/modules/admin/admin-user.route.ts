import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { changeUserRole, listAdminUsers } from "./admin-user.controller.ts"

export const adminUserRouter = Router()

// TEMPORARY: authentication only. Restrict this router to admins when the
// admin-only guards are introduced (FR-AUTH-03 / FR-AUTH-04).
adminUserRouter.use(requireAuth)

adminUserRouter.get("/", listAdminUsers)
adminUserRouter.patch("/:userId/role", changeUserRole)
