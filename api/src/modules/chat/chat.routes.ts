import { GoogleGenAI } from "@google/genai"
import { Router, type Response } from "express"

import { getGeminiKey } from "../../config/env.ts"
import { normalizeUserRole } from "../../domain/roles.ts"
import { requireAuth } from "../../middleware/require-auth.ts"
import { buildChatDataContext, type ChatActor } from "./chat-data.ts"
import { buildChatSystemInstruction } from "./chat-prompt.ts"
import { findRelevantFaqs } from "./faq-retrieval.ts"

export const chatRouter = Router()
const env = getGeminiKey()
const ai = new GoogleGenAI({ apiKey: env.gemini_api_key })

// The assistant answers with account data, so every chat request must resolve
// to a signed-in user. The route-level read below decides what that user may
// see: passengers only their own booking, staff only payment transactions.
chatRouter.use(requireAuth)

function readChatActor(res: Response): ChatActor {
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

chatRouter.post("/", async (req, res) => {
  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : ""

  if (!message) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Chat message is required.",
      },
    })
    return
  }

  try {
    // Ground the model in the curated FAQ entries that match this message, so
    // policy answers come from our own list instead of the model's guess.
    const faqMatches = findRelevantFaqs(message)

    // Data access is opt-in per message and role-scoped. A database failure
    // must not take chat down, but the model is told not to invent references.
    let dataContext: string | null = null

    try {
      dataContext = await buildChatDataContext(readChatActor(res), message)
    } catch {
      dataContext = [
        "## Live account data",
        "- Account data could not be loaded right now. Do not invent a booking reference or transaction id; ask the user to try again.",
      ].join("\n")
    }

    const interaction = await ai.interactions.create({
      model: env.gemini_model as string,
      input: message,
      system_instruction: buildChatSystemInstruction(faqMatches, dataContext),
    })

    res.json({
      data: {
        reply: interaction.output_text ?? "",
        sources: faqMatches.map(({ faq }) => ({
          id: faq.id,
          category: faq.category,
          question: faq.question,
        })),
      },
    })
  } catch {
    res.status(500).json({
      error: {
        code: "CHAT_FAILED",
        message: "Could not get a reply from the assistant.",
      },
    })
  }
})

chatRouter.get("/general", async (_req, res) => {
  const interaction = await ai.interactions.create({
    model: env.gemini_model as string,
    input: "how earth rotates",
  })
  console.log(interaction.output_text)
  res.send({
    message: interaction.output_text,
  })
})

chatRouter.get("/stream", async (_req, res) => {
  res.setHeader("Content-Type", "text/plain")
  const stream = await ai.interactions.create({
    model: env.gemini_model as string,
    input: "explain in one line:potato fries good for health or not",
    stream: true,
  })
  for await (const event of stream) {
    console.log(event)
  }
  console.log("Streaming completed!")

  res.end()
})
