import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const geminiKey = process.env.GEMINI_API_KEY;
const groqKey = process.env.GROQ_API_KEY;

if (!geminiKey) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

if (!groqKey) {
  throw new Error("GROQ_API_KEY is missing from .env");
}

// Primary provider: Gemini
const gemini = new GoogleGenAI({
  apiKey: geminiKey,
  httpOptions: {
    timeout: 30000,
  },
});

// Secondary provider: Groq
const groq = new Groq({
  apiKey: groqKey,
});

// Instructions shared by both providers
const SYSTEM_INSTRUCTION = `
You are a helpful AI assistant.

You are having an ongoing conversation with the user.

IMPORTANT RULES:
1. Treat the latest message as part of the conversation. Apply short follow-ups,
   language changes, format changes, and requests like "show me a demo" to the
   most recent relevant topic in the conversation.
   If the last assistant reply was generic or missed the request, continue from
   the last substantive user request instead of treating that reply as the topic.
2. Understand references such as "it", "that", "the second one",
   "make it shorter", and incomplete follow-up questions.
3. Do not answer a follow-up as if it were unrelated to the preceding messages.
4. When a user asks for a broad but answerable coding example, choose a standard
   example and state any reasonable default instead of asking unnecessary
   questions. For a two-pointer demo, a palindrome check is a suitable default.
5. Ask for clarification only when missing information prevents a useful answer.
6. Give clear, useful, well-structured answers.
`;

// Convert conversation history into Gemini's expected format
async function generateWithGemini(question, conversationHistory) {
  console.log("Trying primary provider: Gemini");

  const contents = [
    ...conversationHistory.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    })),
    {
      role: "user",
      parts: [{ text: question }],
    },
  ];

  const response = await gemini.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });

  const answer = response.text?.trim();

  if (!answer) {
    throw new Error("Gemini returned an empty response.");
  }

  return answer;
}

// Convert conversation history into Groq's expected format
async function generateWithGroq(question, conversationHistory) {
  console.log("Trying secondary provider: Groq");

  const messages = [
    {
      role: "system",
      content: SYSTEM_INSTRUCTION,
    },
    ...conversationHistory.map((message) => ({
      role: message.role,
      content: message.content,
    })),
    {
      role: "user",
      content: question,
    },
  ];

  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages,
  });

  const answer = response.choices[0]?.message?.content?.trim();

  if (!answer) {
    throw new Error("Groq returned an empty response.");
  }

  return answer;
}

// Main function with automatic provider fallback
export async function generateAnswer(question, conversationHistory = []) {
  if (!question || typeof question !== "string" || !question.trim()) {
    throw new Error("A valid question must be provided.");
  }

  try {
    return await generateWithGemini(question, conversationHistory);
  } catch (geminiError) {
    console.error("Gemini failed:", geminiError.message);
    console.log("Switching to Groq...");

    try {
      return await generateWithGroq(question, conversationHistory);
    } catch (groqError) {
      console.error("Groq failed:", groqError.message);

      throw new Error(
        `Both LLM providers failed. Gemini: ${geminiError.message}. Groq: ${groqError.message}`
      );
    }
  }
}
