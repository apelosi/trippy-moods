import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function generateMoodFromJournal(journalEntry: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a mood analysis expert. Given a journal entry, identify the single most representative mood word that captures the overall emotional tone. 

Rules:
- Return ONLY a single word (the mood)
- The word must be 20 characters or less
- Choose evocative, descriptive mood words (e.g., "melancholic", "euphoric", "anxious", "serene", "conflicted")
- Avoid generic words like "good", "bad", "fine", "okay"
- Consider the overall emotional journey and dominant feeling

Respond with JSON in this format: { "mood": "word" }`,
        },
        {
          role: "user",
          content: journalEntry,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 100,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const result = JSON.parse(content);
    let mood = result.mood || "reflective";
    
    // Ensure mood is 20 chars or less
    if (mood.length > 20) {
      mood = mood.substring(0, 20);
    }

    return mood;
  } catch (error) {
    console.error("Error generating mood from journal:", error);
    throw new Error("Failed to analyze journal entry");
  }
}
