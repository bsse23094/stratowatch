-- Create the items table
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Note: In a real app, you might want to enable Row Level Security (RLS)
-- and create policies. For a hackathon backend API using service role key,
-- we can keep it simple.

-- Uncomment the following if you want to enable RLS:
-- ALTER TABLE items ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow public read access" ON items FOR SELECT USING (true);
-- CREATE POLICY "Allow public insert access" ON items FOR INSERT WITH CHECK (true);
