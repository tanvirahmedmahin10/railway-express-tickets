import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import {
  changeUserRole,
  getAdminDashboard,
  listAdminUsers,
} from "./admin-user.controller.ts"

export const adminUserRouter = Router()

// Admins only (FR-AUTH-03). Passenger and Operator sessions get 403.
adminUserRouter.use(requireAuth, requireRole("admin"))

// Mounted at `/api/v1/admin`, so every path here is admin-scoped.
adminUserRouter.get("/dashboard", getAdminDashboard)
adminUserRouter.get("/users", listAdminUsers)
adminUserRouter.patch("/users/:userId/role", changeUserRole)
