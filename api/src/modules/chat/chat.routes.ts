import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";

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
    const interaction = await ai.interactions.create({
      model: env.gemini_model as string,
      input: message,
    })

    res.json({
      data: {
        reply: interaction.output_text ?? "",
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