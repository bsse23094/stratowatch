import { Request, Response, RequestHandler } from 'express';
import { getGroqChatCompletion } from '../services/groqService';

// Controller for AI Chat
// Business logic for AI features should be placed here
export const chatWithAI: RequestHandler = async (req, res, next) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const reply = await getGroqChatCompletion(message);
    res.json({ reply });
  } catch (error) {
    next(error);
  }
};
