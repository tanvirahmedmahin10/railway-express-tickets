import { Router } from "express"

import { requireAuth } from "../../middleware/require-auth.ts"
import { requireRole } from "../../middleware/require-role.ts"
import {
  createTrainHandler,
  deleteTrainHandler,
  getTrainHandler,
  listTrainsHandler,
  updateTrainHandler,
} from "./train.controller.ts"

export const trainRouter = Router()

// Operators manage only the trains they created; admins manage every train.
// Ownership is enforced again in the service filter for read/update/delete.
trainRouter.use(requireAuth, requireRole("operator", "admin"))

trainRouter.get("/", listTrainsHandler)
trainRouter.post("/", createTrainHandler)
trainRouter.get("/:trainId", getTrainHandler)
trainRouter.patch("/:trainId", updateTrainHandler)
trainRouter.delete("/:trainId", deleteTrainHandler)
