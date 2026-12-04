import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import { changeUserRole, listAdminUsers } from "./admin-user.controller.ts"

export const adminUserRouter = Router()

// Admins only (FR-AUTH-03). Passenger and Operator sessions get 403.
adminUserRouter.use(requireAuth, requireRole("admin"))

adminUserRouter.get("/", listAdminUsers)
adminUserRouter.patch("/:userId/role", changeUserRole)
