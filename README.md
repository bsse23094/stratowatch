# CodeRush - Hackathon Boilerplate

CodeRush is a full-stack, production-ready boilerplate designed for hackathons. Ship your ideas faster with a modern tech stack.

## Tech Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS v4
- **Backend**: Node.js, Express, TypeScript
- **Database & Auth**: Supabase (PostgreSQL)
- **AI Integration**: Groq API

## Folder Structure
```
coderush/
├── frontend/           # React + Vite frontend
│   ├── src/            # Source code (pages, components, libs)
│   ├── index.html      # HTML entry point
│   └── vite.config.ts  # Vite configuration
├── backend/            # Express + Node.js backend
│   ├── src/            # Controllers, routes, and services
│   ├── index.ts        # Server entry point
│   └── tsconfig.json   # TypeScript config
└── supabase/           # Database schema and migrations
    └── schema.sql      # Initial database schema
```

## Getting Started

### 1. Install Dependencies
You need to install dependencies for both the frontend and backend.
```bash
# In the frontend directory
cd frontend
npm install

# In the backend directory
cd ../backend
npm install
```

### 2. Environment Variables

**Frontend (`frontend/.env`)**:
Copy `frontend/.env.example` to `frontend/.env` and fill in:
- `VITE_API_BASE_URL`: Defaults to `http://localhost:3000/api`
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key

**Backend (`backend/.env`)**:
Copy `backend/.env.example` to `backend/.env` and fill in:
- `PORT`: Defaults to 3000
- `GROQ_API_KEY`: Get your free API key from [Groq Console](https://console.groq.com/)
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (found in Project Settings -> API)

### 3. Setup Supabase
1. Create a new project at [Supabase](https://supabase.com).
2. Go to the SQL Editor in your Supabase dashboard.
3. Copy the contents of `supabase/schema.sql` and run it to create the necessary tables.
4. (Optional) If you want public frontend inserts, uncomment the RLS policies in the `schema.sql`. For this boilerplate, the backend uses the service_role key to bypass RLS.

### 4. Running Locally

**Start the Backend**:
```bash
cd backend
npm run dev
```

**Start the Frontend**:
```bash
cd frontend
npm run dev
```

Your frontend will be running at [http://localhost:5173](http://localhost:5173).
Your backend API will be running at [http://localhost:3000](http://localhost:3000).

## API Documentation

- `GET /api/health` - Check backend health status
- `POST /api/ai/chat` - Send a message to the AI
  - Body: `{ "message": "your prompt" }`
- `GET /api/items` - Fetch all items from the database
- `POST /api/items` - Add a new item to the database
  - Body: `{ "title": "...", "description": "..." }`

## Common Troubleshooting Tips
- **Backend AI Route fails**: Make sure your `GROQ_API_KEY` is set correctly in `backend/.env`.
- **Database fetch fails**: Ensure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are correct, and that you ran the `schema.sql` in Supabase.
- **Frontend can't connect to backend**: Ensure `VITE_API_BASE_URL` matches the backend port (default `http://localhost:3000/api`).

Happy Hacking!
