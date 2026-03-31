import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { messages, tools, system } = req.body;

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system,
      tools,
      messages,
    });

    res.status(200).json(response);
  } catch (err) {
    console.error("Anthropic error:", err);
    const status = err.status || 500;
    const message = err.error?.error?.message || err.error?.message || err.message;
    res.status(status).json({ error: message });
  }
}
