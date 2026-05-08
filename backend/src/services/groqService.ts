import { Groq } from 'groq-sdk';
import dotenv from 'dotenv';

dotenv.config();

// Ensure you have GROQ_API_KEY set in your .env file
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Get a chat completion from Groq
 * @param message The user's prompt
 * @returns The AI's response text
 */
export const getGroqChatCompletion = async (message: string): Promise<string> => {
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are a helpful, fast, and concise AI assistant for a hackathon project.',
        },
        {
          role: 'user',
          content: message,
        },
      ],
      // We use llama-3.3-70b-versatile or llama-3.1-8b-instant. 
      // Instant is highly recommended for low latency hackathon prototypes.
      model: 'llama-3.1-8b-instant',
    });

    return completion.choices[0]?.message?.content || 'No response from AI.';
  } catch (error) {
    console.error('Error calling Groq API:', error);
    throw new Error('Failed to get response from Groq');
  }
};
