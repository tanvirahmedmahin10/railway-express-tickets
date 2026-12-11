import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";
import { buildChatSystemInstruction } from "./chat-prompt.ts";
import { findRelevantFaqs } from "./faq-retrieval.ts";

export const chatRouter=Router()
const env=getGeminiKey()
const ai=new GoogleGenAI({apiKey:env.gemini_api_key})

chatRouter.post('/', async (req, res) => {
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

    const interaction = await ai.interactions.create({
      model: env.gemini_model as string,
      input: message,
      system_instruction: buildChatSystemInstruction(faqMatches),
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

chatRouter.get('/general',async(req,res)=>{
 const interaction = await ai.interactions.create({
    model:env.gemini_model as string,
    input:'how earth rotates'
 })
 console.log(interaction.output_text);
    res.send({
        message:interaction.output_text
    })
})
chatRouter.get("/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/plain");
 const stream = await ai.interactions.create({
    model:env.gemini_model as string,
    input:'explain in one line:potato fries good for health or not',
    stream:true
 })
for await (const event of stream) {
  console.log(event);
}
  console.log("Streaming completed!");

  res.end();
});