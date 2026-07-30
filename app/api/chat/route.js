import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const tools = [
  {
    functionDeclarations: [
      {
        name: "calculator",
        description: "Evaluate a basic math expression. Use for any arithmetic question.",
        parameters: {
          type: "OBJECT",
          properties: {
            expression: {
              type: "STRING",
              description: "A math expression, e.g. '12 * (3 + 4)'",
            },
          },
          required: ["expression"],
        },
      },
      {
        name: "get_time",
        description: "Get the current server date and time.",
        parameters: {
          type: "OBJECT",
          properties: {},
        },
      },
    ],
  },
];

function runTool(name, args) {
  if (name === "calculator") {
    try {
      const result = Function(`"use strict"; return (${args.expression})`)();
      return String(result);
    } catch (e) {
      return "Error evaluating expression.";
    }
  }
  if (name === "get_time") {
    return new Date().toString();
  }
  return "Unknown tool.";
}

export async function POST(req) {
  try {
    const { messages } = await req.json();

    const model = genAI.getGenerativeModel({
      model: "gemini-flash-lite-latest",
      tools,
    });

    let contents = messages.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    let finalText = "";

    for (let i = 0; i < 3; i++) {
      const result = await model.generateContent({ contents });
      const response = result.response;
      const calls = response.functionCalls();

      if (!calls || calls.length === 0) {
        finalText = response.text();
        break;
      }

      contents.push({
        role: "model",
        parts: calls.map((call) => ({
          functionCall: { name: call.name, args: call.args },
        })),
      });

      contents.push({
        role: "user",
        parts: calls.map((call) => ({
          functionResponse: {
            name: call.name,
            response: { result: runTool(call.name, call.args) },
          },
        })),
      });
    }

    return Response.json({ reply: finalText || "Sorry, I couldn't complete that." });
  } catch (error) {
    console.error("Error:", error);
    return Response.json({ reply: "Sorry, something went wrong. Please try again." });
  }
}