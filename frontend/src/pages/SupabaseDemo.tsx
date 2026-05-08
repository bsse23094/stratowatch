import { useState, useEffect } from 'react';
import { Database, Plus, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';

type Item = {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
};

export default function SupabaseDemo() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = async () => {
    setIsFetching(true);
    setError(null);
    try {
      const data = await api.getItems();
      setItems(data);
    } catch (err) {
      setError('Failed to fetch items. Make sure backend is running and Supabase is configured.');
      console.error(err);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchItems();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    try {
      await api.createItem(title, description);
      setTitle('');
      setDescription('');
      fetchItems();
    } catch (err) {
      setError('Failed to create item. Check console for details.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Database className="h-8 w-8 text-primary" />
            Supabase Demo
          </h2>
          <p className="text-muted-foreground mt-2">
            Add items to your Supabase database through the backend API.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-card p-6 rounded-2xl border shadow-sm">
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Build next big thing"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="A short description..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <button
            type="submit"
            disabled={!title.trim() || isLoading}
            className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {isLoading ? 'Adding...' : 'Add Item'}
            <Plus className="ml-2 h-4 w-4" />
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 text-sm">
            {error}
          </div>
        )}
      </div>

      <div className="bg-card border rounded-2xl shadow-sm flex flex-col h-[600px]">
        <div className="p-4 border-b flex items-center justify-between bg-muted/30">
          <h3 className="font-semibold">Items in Database</h3>
          <button 
            onClick={fetchItems}
            disabled={isFetching}
            className="p-2 hover:bg-muted rounded-full transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isFetching && items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Loading items...</div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 px-4 border-2 border-dashed rounded-xl">
              <Database className="h-8 w-8 mx-auto text-muted-foreground mb-3 opacity-50" />
              <p className="text-muted-foreground">No items found.</p>
              <p className="text-sm text-muted-foreground mt-1">Add one using the form!</p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="p-4 rounded-xl border bg-background hover:border-primary/50 transition-colors group">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h4 className="font-semibold">{item.title}</h4>
                    {item.description && (
                      <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                    )}
                    <span className="text-xs text-muted-foreground mt-3 inline-block">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
