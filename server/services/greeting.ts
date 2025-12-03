import OpenAI from "openai";

// Using Replit's AI Integrations for OpenAI access
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
});

export async function generateGreeting(name: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        {
          role: "system",
          content: `You are a playful greeting generator. Generate a single greeting phrase in any language that's warm and friendly. 

Rules:
- Return ONLY the greeting word/phrase (e.g., "Howdy", "Aloha", "Bonjour", "What's up", "Hola", "G'day", "Namaste", "Yo", "Hey there")
- Keep it casual, fun, and welcoming
- Vary between different languages and styles
- The greeting should be short (1-3 words max)
- Do NOT include the person's name - just the greeting itself

Respond with JSON in this format: { "greeting": "word" }`,
        },
        {
          role: "user",
          content: `Generate a random playful greeting for someone named ${name}`,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 50,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const result = JSON.parse(content);
    const greeting = result.greeting || "Hey";
    
    return `${greeting} ${name}`;
  } catch (error) {
    console.error("Error generating greeting:", error);
    // Fallback greetings
    const fallbacks = ["Hey", "Hello", "Hi there", "Howdy", "What's up"];
    const randomFallback = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    return `${randomFallback} ${name}`;
  }
}
