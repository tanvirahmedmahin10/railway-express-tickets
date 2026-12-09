import type { Request, Response } from "express"

import { isUserRole } from "./admin-user.model.ts"
import {
  getDashboardOverview,
  listUsers,
  updateUserRole,
} from "./admin-user.service.ts"

const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 50
const DEFAULT_TREND_DAYS = 14
const MIN_TREND_DAYS = 7
const MAX_TREND_DAYS = 90
const DEFAULT_TOP_N = 5
const MAX_TOP_N = 10

function toPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== "string") {
    return fallback
  }

  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export async function listAdminUsers(req: Request, res: Response) {
  const page = Math.min(toPositiveInt(req.query.page, 1), 10_000)
  const limit = Math.min(
    toPositiveInt(req.query.limit, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  )
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 100)
      : ""

  try {
    const { users, totalItems } = await listUsers({ search, page, limit })
    const totalPages = Math.ceil(totalItems / limit)

    res.json({
      data: users,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    })
  } catch {
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load users.",
      },
    })
  }
}

/**
 * `GET /api/v1/admin/dashboard`
 *
 * Returns every overview widget in one payload so the admin page needs a
 * single request. Optional query params: `days` (7-90, default 14) and
 * `topN` (1-10, default 5).
 */
export async function getAdminDashboard(req: Request, res: Response) {
  const days = Math.min(
    Math.max(toPositiveInt(req.query.days, DEFAULT_TREND_DAYS), MIN_TREND_DAYS),
    MAX_TREND_DAYS
  )
  const topN = Math.min(
    Math.max(toPositiveInt(req.query.topN, DEFAULT_TOP_N), 1),
    MAX_TOP_N
  )

  try {
    const overview = await getDashboardOverview({ days, topN })
    res.json({ data: overview })
  } catch {
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not load dashboard metrics.",
      },
    })
  }
}

export async function changeUserRole(req: Request, res: Response) {
  const body = req.body as { role?: unknown } | undefined

  if (!isUserRole(body?.role)) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Role must be one of: passenger, operator, admin.",
      },
    })
    return
  }

  const rawUserId = req.params.userId
  const userId = Array.isArray(rawUserId) ? rawUserId[0] : rawUserId

  try {
    const user = await updateUserRole(userId, body.role)

    if (!user) {
      res.status(404).json({
        error: {
          code: "USER_NOT_FOUND",
          message: "No user exists with that id.",
        },
      })
      return
    }

    res.json({ data: user })
  } catch {
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not update the user role.",
      },
    })
  }
}
