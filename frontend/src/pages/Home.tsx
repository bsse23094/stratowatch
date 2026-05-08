import { ArrowRight, Sparkles, Database, Code2, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center space-y-12">
      <div className="space-y-6 max-w-3xl">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
          <Rocket className="mr-2 h-4 w-4" />
          Hackathon Ready
        </div>
        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight">
          Ship your idea <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">faster.</span>
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          The ultimate boilerplate for hackathons. React frontend, Node.js backend, 
          Supabase database, and Groq AI all pre-configured and ready to go.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/chat"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          Try AI Chat
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
        <Link
          to="/database"
          className="inline-flex h-12 items-center justify-center rounded-lg border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          View Database Demo
        </Link>
      </div>

      <div className="grid sm:grid-cols-3 gap-8 mt-16 max-w-5xl w-full text-left">
        <div className="flex flex-col gap-3 p-6 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md">
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">
            <Code2 className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold">Modern Stack</h3>
          <p className="text-muted-foreground">React, Vite, Tailwind v4, Express, and TypeScript. Type-safe from front to back.</p>
        </div>
        <div className="flex flex-col gap-3 p-6 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md">
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold">Groq AI Built-in</h3>
          <p className="text-muted-foreground">Blazing fast AI responses using Groq. Kept secure through the backend API.</p>
        </div>
        <div className="flex flex-col gap-3 p-6 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md">
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">
            <Database className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold">Supabase Ready</h3>
          <p className="text-muted-foreground">PostgreSQL database and authentication ready to scale with your app.</p>
        </div>
      </div>
    </div>
  );
}
