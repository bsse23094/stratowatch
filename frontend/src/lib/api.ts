const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export const api = {
  async chat(message: string) {
    const res = await fetch(`${API_BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error('Failed to fetch AI response');
    return res.json();
  },

  async getItems() {
    const res = await fetch(`${API_BASE_URL}/items`);
    if (!res.ok) throw new Error('Failed to fetch items');
    return res.json();
  },

  async createItem(title: string, description: string) {
    const res = await fetch(`${API_BASE_URL}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description }),
    });
    if (!res.ok) throw new Error('Failed to create item');
    return res.json();
  },
};
