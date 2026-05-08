import { Request, Response, RequestHandler } from 'express';
import { supabase } from '../lib/supabase';

// Controller for Items
// Place business logic for database operations here
export const getItems: RequestHandler = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const createItem: RequestHandler = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    
    if (!title) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    const { data, error } = await supabase
      .from('items')
      .insert([{ title, description }])
      .select()
      .single();

    if (error) throw error;
    
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
};
