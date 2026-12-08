import type { Request, Response } from "express"
import { ObjectId } from "mongodb"

import { normalizeUserRole } from "../../domain/roles.ts"
import { isTrainStatus, type TrainStatus } from "./train.model.ts"
import {
  createTrain,
  deleteTrain,
  getPublicTrainById,
  getTrainById,
  listPublicTrains,
  listTrains,
  updateTrain,
  type TrainActor,
  type TrainInput,
  type TrainPatch,
} from "./train.service.ts"

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const CODE_PATTERN = /^[A-Z0-9-]{2,20}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

type Body = Record<string, unknown>

function toPositiveInt(value: unknown, fallback: number) {
  if (typeof value !== "string") {
    return fallback
  }

  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function readActor(res: Response): TrainActor {
  const user = res.locals.user as
    | {
        id?: unknown
        name?: unknown
        email?: unknown
        role?: unknown
      }
    | undefined

  return {
    id: typeof user?.id === "string" ? user.id : String(user?.id ?? ""),
    name: typeof user?.name === "string" ? user.name : "",
    email: typeof user?.email === "string" ? user.email : "",
    role: normalizeUserRole(user?.role),
  }
}

function readTrainId(req: Request): string | null {
  const raw = req.params.trainId
  const value = Array.isArray(raw) ? raw[0] : raw

  return typeof value === "string" && ObjectId.isValid(value) ? value : null
}

function readStatus(value: unknown): TrainStatus | null {
  return isTrainStatus(value) ? value : null
}

function parseCreate(body: Body): { value: TrainInput } | { error: string } {
  const name = typeof body.name === "string" ? body.name.trim() : ""

  if (name.length < 2 || name.length > 80) {
    return { error: "Train name must be between 2 and 80 characters." }
  }

  const code =
    typeof body.code === "string" ? body.code.trim().toUpperCase() : ""

  if (!CODE_PATTERN.test(code)) {
    return {
      error:
        "Train code must be 2–20 uppercase letters, digits, or hyphens.",
    }
  }

  const origin = typeof body.origin === "string" ? body.origin.trim() : ""

  if (origin.length < 2 || origin.length > 80) {
    return { error: "Origin station must be between 2 and 80 characters." }
  }

  const destination =
    typeof body.destination === "string" ? body.destination.trim() : ""

  if (destination.length < 2 || destination.length > 80) {
    return { error: "Destination station must be between 2 and 80 characters." }
  }

  if (origin.toLowerCase() === destination.toLowerCase()) {
    return { error: "Origin and destination must be different stations." }
  }

  const departureTime =
    typeof body.departureTime === "string" ? body.departureTime.trim() : ""

  if (!TIME_PATTERN.test(departureTime)) {
    return { error: "Departure time must use 24-hour HH:mm format." }
  }

  const arrivalTime =
    typeof body.arrivalTime === "string" ? body.arrivalTime.trim() : ""

  if (!TIME_PATTERN.test(arrivalTime)) {
    return { error: "Arrival time must use 24-hour HH:mm format." }
  }

  if (departureTime === arrivalTime) {
    return { error: "Arrival time must be different from departure time." }
  }

  const fareBdt = Number(body.fareBdt)

  if (
    body.fareBdt === undefined ||
    body.fareBdt === "" ||
    !Number.isInteger(fareBdt) ||
    fareBdt < 1
  ) {
    return { error: "Ticket price must be a whole number of BDT (at least 1)." }
  }

  const seatCapacity = Number(body.seatCapacity)

  if (
    body.seatCapacity === undefined ||
    body.seatCapacity === "" ||
    !Number.isInteger(seatCapacity) ||
    seatCapacity < 1 ||
    seatCapacity > 100
  ) {
    return { error: "Seat capacity must be a whole number from 1 to 100." }
  }

  let status: TrainStatus = "ACTIVE"

  if (body.status !== undefined) {
    const parsedStatus = readStatus(body.status)

    if (!parsedStatus) {
      return { error: 'Status must be "ACTIVE" or "INACTIVE".' }
    }

    status = parsedStatus
  }

  return {
    value: {
      name,
      code,
      origin,
      destination,
      departureTime,
      arrivalTime,
      fareBdt,
      seatCapacity,
      status,
    },
  }
}

function parsePatch(body: Body): { value: TrainPatch } | { error: string } {
  const patch: TrainPatch = {}

  if (body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : ""

    if (name.length < 2 || name.length > 80) {
      return { error: "Train name must be between 2 and 80 characters." }
    }

    patch.name = name
  }

  if (body.code !== undefined) {
    const code =
      typeof body.code === "string" ? body.code.trim().toUpperCase() : ""

    if (!CODE_PATTERN.test(code)) {
      return {
        error:
          "Train code must be 2–20 uppercase letters, digits, or hyphens.",
      }
    }

    patch.code = code
  }

  if (body.origin !== undefined) {
    const origin = typeof body.origin === "string" ? body.origin.trim() : ""

    if (origin.length < 2 || origin.length > 80) {
      return { error: "Origin station must be between 2 and 80 characters." }
    }

    patch.origin = origin
  }

  if (body.destination !== undefined) {
    const destination =
      typeof body.destination === "string" ? body.destination.trim() : ""

    if (destination.length < 2 || destination.length > 80) {
      return {
        error: "Destination station must be between 2 and 80 characters.",
      }
    }

    patch.destination = destination
  }

  if (
    patch.origin !== undefined &&
    patch.destination !== undefined &&
    patch.origin.toLowerCase() === patch.destination.toLowerCase()
  ) {
    return { error: "Origin and destination must be different stations." }
  }

  if (body.departureTime !== undefined) {
    const departureTime =
      typeof body.departureTime === "string" ? body.departureTime.trim() : ""

    if (!TIME_PATTERN.test(departureTime)) {
      return { error: "Departure time must use 24-hour HH:mm format." }
    }

    patch.departureTime = departureTime
  }

  if (body.arrivalTime !== undefined) {
    const arrivalTime =
      typeof body.arrivalTime === "string" ? body.arrivalTime.trim() : ""

    if (!TIME_PATTERN.test(arrivalTime)) {
      return { error: "Arrival time must use 24-hour HH:mm format." }
    }

    patch.arrivalTime = arrivalTime
  }

  if (
    patch.departureTime !== undefined &&
    patch.arrivalTime !== undefined &&
    patch.departureTime === patch.arrivalTime
  ) {
    return { error: "Arrival time must be different from departure time." }
  }

  if (body.fareBdt !== undefined) {
    const fareBdt = Number(body.fareBdt)

    if (body.fareBdt === "" || !Number.isInteger(fareBdt) || fareBdt < 1) {
      return {
        error: "Ticket price must be a whole number of BDT (at least 1).",
      }
    }

    patch.fareBdt = fareBdt
  }

  if (body.seatCapacity !== undefined) {
    const seatCapacity = Number(body.seatCapacity)

    if (
      body.seatCapacity === "" ||
      !Number.isInteger(seatCapacity) ||
      seatCapacity < 1 ||
      seatCapacity > 100
    ) {
      return { error: "Seat capacity must be a whole number from 1 to 100." }
    }

    patch.seatCapacity = seatCapacity
  }

  if (body.status !== undefined) {
    const status = readStatus(body.status)

    if (!status) {
      return { error: 'Status must be "ACTIVE" or "INACTIVE".' }
    }

    patch.status = status
  }

  if (Object.keys(patch).length === 0) {
    return { error: "Provide at least one field to update." }
  }

  return { value: patch }
}

function isDuplicateKey(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: number }).code === 11000
  )
}

function sendValidationError(res: Response, message: string) {
  res.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message,
    },
  })
}

function sendInternalError(res: Response, message: string) {
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message,
    },
  })
}

function sendNotFound(res: Response) {
  res.status(404).json({
    error: {
      code: "TRAIN_NOT_FOUND",
      message: "No train exists with that id, or it belongs to another operator.",
    },
  })
}

function readQueryText(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === "string" ? raw.trim().slice(0, 100) : ""
}

export async function listPublicTrainsHandler(req: Request, res: Response) {
  const origin = readQueryText(req.query.origin ?? req.query.from)
  const destination = readQueryText(req.query.destination ?? req.query.to)
  const search = readQueryText(req.query.q ?? req.query.search)

  try {
    const { trains, totalItems } = await listPublicTrains({
      origin,
      destination,
      search,
    })

    res.json({
      data: trains,
      pagination: {
        page: 1,
        limit: totalItems,
        totalItems,
        totalPages: totalItems > 0 ? 1 : 0,
        hasPrevPage: false,
        hasNextPage: false,
      },
    })
  } catch {
    sendInternalError(res, "Could not load trains.")
  }
}

export async function getPublicTrainHandler(req: Request, res: Response) {
  const trainId = readTrainId(req)

  if (!trainId) {
    sendValidationError(res, "Train id must be a valid ObjectId.")
    return
  }

  try {
    const train = await getPublicTrainById(trainId)

    if (!train) {
      res.status(404).json({
        error: {
          code: "TRAIN_NOT_FOUND",
          message: "No train exists with that id.",
        },
      })
      return
    }

    res.json({ data: train })
  } catch {
    sendInternalError(res, "Could not load the train.")
  }
}

export async function listTrainsHandler(req: Request, res: Response) {
  const page = Math.min(toPositiveInt(req.query.page, 1), 10_000)
  const limit = Math.min(
    toPositiveInt(req.query.limit, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE
  )
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 100)
      : ""

  let status: TrainStatus | undefined

  if (req.query.status !== undefined) {
    const parsedStatus = readStatus(req.query.status)

    if (!parsedStatus) {
      sendValidationError(res, 'Status must be "ACTIVE" or "INACTIVE".')
      return
    }

    status = parsedStatus
  }

  try {
    const { trains, totalItems } = await listTrains({
      search,
      status,
      page,
      limit,
      actor: readActor(res),
    })
    const totalPages = Math.ceil(totalItems / limit)

    res.json({
      data: trains,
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
    sendInternalError(res, "Could not load trains.")
  }
}

export async function getTrainHandler(req: Request, res: Response) {
  const trainId = readTrainId(req)

  if (!trainId) {
    sendValidationError(res, "Train id must be a valid ObjectId.")
    return
  }

  try {
    const train = await getTrainById(trainId, readActor(res))

    if (!train) {
      sendNotFound(res)
      return
    }

    res.json({ data: train })
  } catch {
    sendInternalError(res, "Could not load the train.")
  }
}

export async function createTrainHandler(req: Request, res: Response) {
  const parsed = parseCreate((req.body ?? {}) as Body)

  if ("error" in parsed) {
    sendValidationError(res, parsed.error)
    return
  }

  try {
    const train = await createTrain(parsed.value, readActor(res))
    res.status(201).json({ data: train })
  } catch (error) {
    if (isDuplicateKey(error)) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_RESOURCE",
          message: "A train with that code already exists.",
        },
      })
      return
    }

    sendInternalError(res, "Could not save the train.")
  }
}

export async function updateTrainHandler(req: Request, res: Response) {
  const trainId = readTrainId(req)

  if (!trainId) {
    sendValidationError(res, "Train id must be a valid ObjectId.")
    return
  }

  const parsed = parsePatch((req.body ?? {}) as Body)

  if ("error" in parsed) {
    sendValidationError(res, parsed.error)
    return
  }

  try {
    const train = await updateTrain(trainId, parsed.value, readActor(res))

    if (!train) {
      sendNotFound(res)
      return
    }

    res.json({ data: train })
  } catch (error) {
    if (isDuplicateKey(error)) {
      res.status(409).json({
        error: {
          code: "DUPLICATE_RESOURCE",
          message: "A train with that code already exists.",
        },
      })
      return
    }

    sendInternalError(res, "Could not update the train.")
  }
}

export async function deleteTrainHandler(req: Request, res: Response) {
  const trainId = readTrainId(req)

  if (!trainId) {
    sendValidationError(res, "Train id must be a valid ObjectId.")
    return
  }

  try {
    const deleted = await deleteTrain(trainId, readActor(res))

    if (!deleted) {
      sendNotFound(res)
      return
    }

    res.json({ data: { id: trainId } })
  } catch {
    sendInternalError(res, "Could not delete the train.")
  }
}
