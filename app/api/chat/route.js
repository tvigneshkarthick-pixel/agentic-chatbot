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
  const { messages } = await req.json();

  const model = genAI.getGenerativeModel({
    model: "gemini-flash-lite-latest",
    tools,
  });

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));
  const lastMessage = messages[messages.length - 1].content;

  const chat = model.startChat({ history });
  let result = await chat.sendMessage(lastMessage);

  for (let i = 0; i < 5; i++) {
    const calls = result.response.functionCalls();

    if (!calls || calls.length === 0) {
      break;
    }

    const responses = calls.map((call) => ({
      functionResponse: {
        name: call.name,
        response: { result: runTool(call.name, call.args) },
      },
    }));

    result = await chat.sendMessage(responses);
  }

  const finalText = result.response.text();
  return Response.json({ reply: finalText || "Sorry, I couldn't complete that." });
}