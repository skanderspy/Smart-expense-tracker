# Smart Expense Tracker — Architecture & Developer Guide

A comprehensive reference covering the system architecture, tech stack, code patterns, and Docker concepts used in this project.

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Backend Architecture — MVC Pattern](#4-backend-architecture--mvc-pattern)
5. [Frontend Architecture — Component + Context Pattern](#5-frontend-architecture--component--context-pattern)
6. [Data Flow — End to End](#6-data-flow--end-to-end)
7. [Database Design](#7-database-design)
8. [Docker Concepts Used](#8-docker-concepts-used)
9. [Environment Configuration](#9-environment-configuration)
10. [API Reference](#10-api-reference)

---

## 1. System Overview

The Smart Expense Tracker is a **full-stack web application** split into three independently deployable services:

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (User)                        │
│                  http://localhost:3000                        │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Frontend Container  (Nginx + React)             │
│                     Port: 3000 → 80                          │
│           Serves static built React application              │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP REST API calls
                         │ http://localhost:5000/api
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Backend Container  (Node.js + Express)          │
│                     Port: 5000                               │
│           Handles business logic, data validation            │
└────────────────────────┬────────────────────────────────────┘
                         │ SQL via Knex.js
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Database Container  (PostgreSQL 13)             │
│                     Port: 5432                               │
│           Persists all expense data permanently              │
│           Data stored in Docker Volume: postgres_data        │
└─────────────────────────────────────────────────────────────┘
```

**Key principle**: The browser never talks directly to the database. All data access flows through the REST API. This separation ensures security, maintainability, and scalability.

---

## 2. Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| **React** | 18 | UI component framework |
| **TypeScript** | 5 | Static type safety |
| **Vite** | 6 | Build tool and dev server |
| **TailwindCSS** | 4 | Utility-first CSS styling |
| **shadcn/ui + Radix UI** | latest | Accessible headless UI components |
| **MUI (Material UI)** | 7 | Additional UI components |
| **Lucide React** | latest | Icon library |
| **date-fns** | 3 | Date formatting and manipulation |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| **Node.js** | 18 | JavaScript runtime |
| **Express.js** | 4 | HTTP server and routing framework |
| **TypeScript** | 5 | Static type safety |
| **Knex.js** | latest | SQL query builder and migration tool |
| **dotenv** | latest | Environment variable management |
| **cors** | latest | Cross-Origin Resource Sharing middleware |

### Database
| Technology | Version | Purpose |
|---|---|---|
| **PostgreSQL** | 13 | Relational database for persistent storage |

### Infrastructure
| Technology | Purpose |
|---|---|
| **Docker** | Container runtime |
| **Docker Compose** | Multi-container orchestration |
| **Nginx** | Production web server for serving frontend static files |

---

## 3. Project Structure

```
Smart Expense Tracker/
│
├── 📄 docker-compose.yml          # Orchestrates all three services
├── 📄 Dockerfile                  # Builds the frontend container
├── 📄 nginx.conf                  # Nginx config for serving React app
├── 📄 vite.config.ts              # Vite bundler config + dev proxy
├── 📄 .env.example                # Template for environment variables
│
├── 📁 src/                        # Frontend source code
│   ├── 📄 main.tsx                # React entry point
│   ├── 📁 app/
│   │   ├── 📄 App.tsx             # Root component, layout, routing
│   │   ├── 📄 types.ts            # Shared TypeScript types/interfaces
│   │   └── 📁 components/
│   │       ├── 📄 Dashboard.tsx   # Analytics and charts view
│   │       ├── 📄 ExpenseList.tsx # List, filter, delete expenses
│   │       ├── 📄 ExpenseForm.tsx # Add/edit expense form
│   │       └── 📄 BudgetTracker.tsx # Budget limits UI
│   ├── 📁 contexts/
│   │   └── 📄 DatabaseContext.tsx # Global state + API interaction layer
│   └── 📁 lib/
│       ├── 📄 api.ts              # HTTP client (fetch wrapper)
│       └── 📄 apiQueries.ts       # Named query functions for all endpoints
│
└── 📁 backend/                    # Backend source code
    ├── 📄 Dockerfile              # Builds the backend container
    ├── 📄 knexfile.js             # Knex CLI config (for migrations)
    ├── 📄 .env                    # Local dev environment variables
    └── 📁 src/
        ├── 📄 index.ts            # Express app entry point
        ├── 📁 config/
        │   └── 📄 database.ts     # Knex instance (DB connection)
        ├── 📁 routes/
        │   └── 📄 expenseRoutes.ts # URL-to-controller mapping
        ├── 📁 controllers/
        │   └── 📄 expenseController.ts # Request handling + validation
        └── 📁 models/
            └── 📄 expense.ts      # Database queries (CRUD operations)
```

---

## 4. Backend Architecture — MVC Pattern

The backend follows the **MVC (Model-View-Controller)** pattern, separating concerns into three distinct layers.

```
HTTP Request
     │
     ▼
┌──────────┐     ┌─────────────┐     ┌───────────┐     ┌──────────────┐
│  Routes  │────▶│  Controller │────▶│   Model   │────▶│  PostgreSQL  │
│          │     │             │     │           │     │   Database   │
│ URL map  │     │  Validates  │     │  Executes │     │              │
│          │◀────│  Responds   │◀────│  SQL via  │◀────│              │
└──────────┘     └─────────────┘     │   Knex    │     └──────────────┘
                                     └───────────┘
HTTP Response
```

### Layer 1: Routes (`backend/src/routes/expenseRoutes.ts`)

Routes define the mapping between HTTP methods/URLs and controller functions. They contain **no business logic** — just wiring.

```typescript
// expenseRoutes.ts
import { Router } from 'express';
import * as expenseController from '../controllers/expenseController';

const router = Router();

router.get('/',             expenseController.getExpenses);       // GET    /api/expenses
router.post('/',            expenseController.createExpense);     // POST   /api/expenses
router.get('/categories',   expenseController.getCategorySpending); // GET  /api/expenses/categories
router.get('/:id',          expenseController.getExpense);        // GET    /api/expenses/:id
router.put('/:id',          expenseController.updateExpense);     // PUT    /api/expenses/:id
router.delete('/:id',       expenseController.deleteExpense);     // DELETE /api/expenses/:id

export default router;
```

### Layer 2: Controller (`backend/src/controllers/expenseController.ts`)

Controllers handle the HTTP request/response cycle. They:
- Parse and validate incoming request data
- Call the Model layer for data operations
- Send back appropriate HTTP responses with status codes

```typescript
// expenseController.ts — example: createExpense
export const createExpense = async (req: Request, res: Response) => {
  try {
    const { amount, category, date, notes } = req.body;

    // Validation
    if (!amount || !category || !date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Delegate data operation to Model
    const expense = await ExpenseModel.create({ amount, category, date, notes });

    // Respond with created resource
    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
```

### Layer 3: Model (`backend/src/models/expense.ts`)

Models contain all **database interaction logic**. They use Knex.js to build and execute SQL queries. No HTTP concepts exist here — only data.

```typescript
// expense.ts — Model layer using Knex query builder
export class ExpenseModel {
  static async getAll(filters: ExpenseFilters = {}): Promise<Expense[]> {
    let query = db('expenses').select('*');

    if (filters.category) {
      query = query.where('category', filters.category);
    }
    if (filters.startDate) {
      query = query.where('date', '>=', filters.startDate);
    }

    return query.orderBy('date', 'desc');
  }

  static async create(data: CreateExpenseData): Promise<Expense> {
    const [expense] = await db('expenses').insert(data).returning('*');
    return expense;
  }
}
```

### Entry Point (`backend/src/index.ts`)

The Express app is wired up here — middleware, routes, health checks, and error handling are all registered in one place.

```typescript
// index.ts
const app = express();

app.use(cors());           // Allow frontend to call the API
app.use(express.json());   // Parse JSON request bodies

app.use('/api/expenses', expenseRoutes);  // Mount routes

app.get('/health', async (req, res) => {
  await db.raw('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
});

app.listen(5000);
```

### Database Config (`backend/src/config/database.ts`)

A single shared Knex instance is created and exported. All models import this instance — no connection is opened twice.

```typescript
// database.ts
const db: Knex = knex({
  client: 'pg',
  connection: {
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT || '5432'),
    user:     process.env.DB_USER     || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME     || 'expense_tracker',
  },
});

export default db;  // Imported by all models
```

---

## 5. Frontend Architecture — Component + Context Pattern

The frontend uses React's **Context + Custom Hook** pattern for global state management, combined with a layered API client.

```
┌─────────────────────────────────────────────────────────────┐
│                          App.tsx                             │
│                  (Root, wraps everything in                  │
│                   <DatabaseProvider>)                        │
└──────────────────────────┬──────────────────────────────────┘
                           │ provides context
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
  ┌──────────────┐ ┌─────────────┐ ┌──────────────────┐
  │  Dashboard   │ │ ExpenseList │ │   ExpenseForm    │
  │  Component   │ │  Component  │ │    Component     │
  └──────┬───────┘ └──────┬──────┘ └────────┬─────────┘
         │                │                  │
         └────────────────┴──────────────────┘
                          │ useDatabase() hook
                          ▼
         ┌────────────────────────────────────┐
         │        DatabaseContext.tsx          │
         │  - expenses state                   │
         │  - loading / error state            │
         │  - addExpense()                     │
         │  - updateExpense()                  │
         │  - deleteExpense()                  │
         │  - refreshExpenses()                │
         │  - getCategorySpending()            │
         └──────────────┬─────────────────────┘
                        │ calls
                        ▼
         ┌────────────────────────────────────┐
         │          apiQueries.ts             │
         │  - createExpense()  → POST         │
         │  - getExpenses()    → GET          │
         │  - updateExpense()  → PUT          │
         │  - deleteExpense()  → DELETE       │
         │  - getCategorySpending() → GET     │
         └──────────────┬─────────────────────┘
                        │ uses
                        ▼
         ┌────────────────────────────────────┐
         │             api.ts                 │
         │  ApiClient class                   │
         │  - get(), post(), put(), delete()  │
         │  - Error handling                  │
         │  - Base URL config                 │
         └────────────────────────────────────┘
                        │ fetch()
                        ▼
              Backend REST API
```

### Global State — DatabaseContext (`src/contexts/DatabaseContext.tsx`)

One context holds all expense data and exposes functions to modify it. Any component in the tree can call `useDatabase()` to access state without prop drilling.

```typescript
// DatabaseContext.tsx — how to consume the context in any component
import { useDatabase } from '../contexts/DatabaseContext';

function ExpenseForm() {
  const { addExpense, loading, error } = useDatabase();

  const handleSubmit = async (formData) => {
    await addExpense({
      amount: formData.amount,
      category: formData.category,
      date: formData.date,
      notes: formData.notes,
    });
    // expenses list in all components updates automatically
  };
}
```

### API Client — Two-Layer Design

**Layer 1: `api.ts`** — Generic HTTP client. Handles `fetch`, error handling, and headers. Knows nothing about expenses.

```typescript
// api.ts — reusable HTTP methods
class ApiClient {
  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = `${this.baseUrl}${endpoint}?${new URLSearchParams(params)}`;
    const response = await fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
    if (!response.ok) throw new Error('Request failed');
    return response.json();
  }

  async post<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  }
}

export const apiClient = new ApiClient('http://localhost:5000/api');
```

**Layer 2: `apiQueries.ts`** — Domain-specific query functions. Uses `apiClient` but speaks the language of expenses.

```typescript
// apiQueries.ts — expense-specific API functions
export const apiQueries = {
  async createExpense(expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<Expense> {
    return apiClient.post<Expense>('/expenses', expense);
  },

  async getExpenses(filters: ExpenseFilters = {}): Promise<Expense[]> {
    return apiClient.get<Expense[]>('/expenses', filters as Record<string, string>);
  },

  async deleteExpense(id: string): Promise<boolean> {
    await apiClient.delete(`/expenses/${id}`);
    return true;
  },
};
```

### Shared Types (`src/app/types.ts`)

TypeScript interfaces defined once and shared across components to enforce consistency.

```typescript
// types.ts
export interface Expense {
  id: string;
  amount: number;
  category: Category;
  date: string;          // ISO date string e.g. "2026-03-17"
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type Category =
  | 'Food & Dining' | 'Transportation' | 'Entertainment'
  | 'Shopping'      | 'Utilities'      | 'Health'
  | 'Travel'        | 'Other';
```

---

## 6. Data Flow — End to End

Here is the complete flow when a user submits the "Add Expense" form:

```
1. USER fills in the form (amount: 600, category: Other, date: 17-03-2026)
         │
         ▼
2. ExpenseForm.tsx calls:
   const { addExpense } = useDatabase();
   await addExpense({ amount: 600, category: 'Other', date: '2026-03-17' });
         │
         ▼
3. DatabaseContext.tsx calls:
   const newExpense = await apiQueries.createExpense(expense);
   setExpenses(prev => [...prev, newExpense]);  // optimistic UI update
         │
         ▼
4. apiQueries.ts calls:
   return apiClient.post<Expense>('/expenses', expense);
         │
         ▼
5. api.ts executes:
   fetch('http://localhost:5000/api/expenses', {
     method: 'POST',
     body: JSON.stringify({ amount: 600, category: 'Other', date: '2026-03-17' })
   });
         │
         ▼  (crosses Docker network boundary from browser to container)
         │
6. Backend: Express router matches POST /api/expenses
   → expenseController.createExpense(req, res) is called
         │
         ▼
7. Controller validates the request body,
   then calls: ExpenseModel.create({ amount, category, date })
         │
         ▼
8. Model executes Knex query:
   db('expenses').insert({ amount: 600, category: 'Other', ... }).returning('*')
         │
         ▼  (Knex converts to SQL and sends to PostgreSQL)
         │
9. PostgreSQL stores row in the expenses table (in postgres_data Docker volume)
   Returns: { id: "uuid-...", amount: 600, category: "Other", ... }
         │
         ▼ (response travels back through each layer)
         │
10. Browser receives the new expense JSON
    → React state updates → UI re-renders with new expense in the list
```

---

## 7. Database Design

### `expenses` Table

```sql
CREATE TABLE expenses (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  amount      DECIMAL(10,2) NOT NULL,
  category    VARCHAR     NOT NULL,
  date        DATE        NOT NULL,
  notes       TEXT,
  created_at  TIMESTAMP   DEFAULT NOW(),
  updated_at  TIMESTAMP   DEFAULT NOW()
);

CREATE INDEX idx_expenses_date     ON expenses(date);
CREATE INDEX idx_expenses_category ON expenses(category);
```

### Knex Migration (`backend/migrations/20240218_create_expenses_table.ts`)

Migrations are versioned scripts that modify the database schema. They support both `up` (apply) and `down` (rollback).

```typescript
exports.up = async function(knex) {
  return knex.schema.createTable('expenses', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.decimal('amount', 10, 2).notNullable();
    table.string('category').notNullable();
    table.date('date').notNullable();
    table.text('notes');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    table.index(['date']);
    table.index(['category']);
  });
};

exports.down = async function(knex) {
  return knex.schema.dropTable('expenses');
};
```

Run migrations:
```bash
# Inside the backend container
docker-compose exec backend npm run migrate

# Locally
cd backend && npx knex migrate:latest
```

---

## 8. Docker Concepts Used

### Concept 1: Dockerfile — Building an Image

A `Dockerfile` is a recipe for building a container image. This project has two Dockerfiles.

**Frontend Dockerfile** uses a **multi-stage build** to keep the final image small:

```dockerfile
# ── Stage 1: Builder ──────────────────────────────────────────
# Full Node.js image with all dev tools — used only to compile
FROM node:18-alpine AS builder

WORKDIR /app

# Accept API URL at build time (baked into the React bundle)
ARG VITE_API_URL=http://localhost:5000/api
ENV VITE_API_URL=$VITE_API_URL

COPY package*.json ./
RUN npm ci                  # Install all dependencies
COPY . .
RUN npm run build           # Outputs compiled files to /app/dist

# ── Stage 2: Production ───────────────────────────────────────
# Tiny Nginx image — only the compiled output is copied here
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html   # Only the built assets
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Why multi-stage?** The final image only contains Nginx + static files (~25MB), not Node.js + node_modules (~400MB).

**Backend Dockerfile** builds and runs the TypeScript API:

```dockerfile
FROM node:18-alpine AS production

WORKDIR /app
RUN apk add --no-cache python3 make g++   # Required for native modules

COPY package*.json ./
COPY tsconfig.json ./
RUN npm install

COPY src ./src
COPY knexfile.js ./
COPY migrations ./migrations

RUN npm run build           # tsc compiles TypeScript → JavaScript in /app/dist

EXPOSE 5000
CMD ["node", "dist/index.js"]
```

---

### Concept 2: docker-compose.yml — Orchestrating Multiple Containers

`docker-compose.yml` defines all services, their relationships, and how they communicate.

```yaml
version: '3.8'

services:

  frontend:
    build:
      context: .                              # Use root Dockerfile
      args:
        - VITE_API_URL=http://localhost:5000/api   # Pass to build-time ARG
    ports:
      - "3000:80"       # host:container — browser accesses port 3000
    depends_on:
      - backend         # Don't start frontend until backend is up

  backend:
    build:
      context: ./backend
      target: production                      # Use the 'production' stage
    ports:
      - "5000:5000"
    environment:
      - DB_HOST=db      # 'db' is the service name — Docker resolves this DNS
      - DB_PORT=5432
      - DB_USER=postgres
      - DB_PASSWORD=postgres
      - DB_NAME=expense_tracker
    depends_on:
      - db

  db:
    image: postgres:13-alpine                 # Use official image, no Dockerfile needed
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
      - POSTGRES_DB=expense_tracker
    volumes:
      - postgres_data:/var/lib/postgresql/data  # Persist data here
    ports:
      - "5432:5432"

volumes:
  postgres_data:          # Named volume — managed by Docker, survives container removal
```

---

### Concept 3: Docker Volumes — Persistent Data

Without a volume, all data is stored inside the container's writable layer. **When the container is removed, the data is gone.**

A named volume mounts a Docker-managed directory into the container:

```
postgres_data volume (on your host machine)
         │
         │ mounted at
         ▼
/var/lib/postgresql/data  (inside the db container)
```

```bash
# Inspect where the volume lives on your host
docker volume inspect smartexpensetracker_postgres_data

# List all volumes
docker volume ls

# Containers can be destroyed, data survives
docker-compose down          # Removes containers — volume stays
docker-compose up -d         # New containers mount the same volume — data is there!

# To deliberately wipe all data:
docker-compose down -v       # -v flag also removes volumes
```

---

### Concept 4: Docker Networking — Container-to-Container Communication

When Docker Compose starts, it creates a **private network** where all services can reach each other by **service name** (not IP address).

```
                 Docker private network: smartexpensetracker_default
                 ┌─────────────────────────────────────────────────┐
                 │                                                   │
                 │   frontend ──── backend ──── db                  │
                 │   (nginx)    (node:5000)  (postgres:5432)        │
                 │                                                   │
                 └─────────────────────────────────────────────────┘
```

The backend connects to the database using `DB_HOST=db` because Docker DNS resolves `db` to the PostgreSQL container's IP automatically.

```typescript
// This works inside Docker because 'db' resolves to the postgres container
connection: { host: process.env.DB_HOST || 'localhost' }  // DB_HOST=db in docker-compose
```

**Important distinction:**
- `backend:5000` works **inside** the Docker network (container-to-container)
- `localhost:5000` works **from your host machine** (browser to container via port mapping)

This is why `VITE_API_URL=http://localhost:5000/api` — the React bundle runs in your **browser**, not inside Docker.

---

### Concept 5: Build Arguments vs Environment Variables

| | Build ARG | ENV variable |
|---|---|---|
| **Set at** | Build time (`docker build`) | Runtime (container start) |
| **Available in** | Dockerfile RUN steps | Running application |
| **Example use** | Baking API URL into React bundle | DB credentials for Node.js |

```dockerfile
# Build ARG — set once during `docker build`, baked into compiled output
ARG VITE_API_URL=http://localhost:5000/api
ENV VITE_API_URL=$VITE_API_URL   # Must assign ARG to ENV for RUN steps to use it
RUN npm run build                # Vite reads VITE_API_URL here and embeds it
```

```yaml
# docker-compose.yml — runtime ENV for backend
environment:
  - DB_HOST=db           # Available as process.env.DB_HOST at runtime
  - DB_PASSWORD=postgres
```

---

### Concept 6: .dockerignore — Faster Builds

`.dockerignore` prevents unnecessary files from being sent to the Docker build context, making builds faster and images smaller.

```dockerignore
# .dockerignore
node_modules/      # Never copy — these are rebuilt inside the container
dist/              # Rebuilt during docker build
.env               # Never bake secrets into images
*.log
.git/
```

---

### Common Docker Commands

```bash
# ── Build & Start ─────────────────────────────────────────────
docker-compose up -d              # Start all services in background
docker-compose up -d --build      # Rebuild images then start

# ── Logs ──────────────────────────────────────────────────────
docker-compose logs -f backend    # Stream backend logs
docker-compose logs --tail=50 db  # Last 50 lines of db logs

# ── Container Status ──────────────────────────────────────────
docker-compose ps                 # Show container status and ports

# ── Execute Commands in Running Containers ────────────────────
docker-compose exec backend npm run migrate        # Run migrations
docker-compose exec db psql -U postgres expense_tracker  # Open psql shell

# ── Stop & Remove ─────────────────────────────────────────────
docker-compose down               # Stop and remove containers (data kept)
docker-compose down -v            # Also remove volumes (wipes database)
docker-compose down --rmi all     # Also remove built images
```

---

## 9. Environment Configuration

### Frontend (build-time, via Dockerfile ARG)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Backend API base URL |

For local development without Docker, create `src/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

Vite's dev server also has a proxy configured in `vite.config.ts`, so `/api/*` requests are automatically forwarded to port 5000:
```typescript
server: {
  proxy: {
    '/api': { target: 'http://localhost:5000', changeOrigin: true },
  },
},
```

### Backend (runtime, via docker-compose or .env)

| Variable | Default | Description |
|---|---|---|
| `DB_HOST` | `localhost` | PostgreSQL host (`db` in Docker) |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `DB_NAME` | `expense_tracker` | Database name |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `development` | Environment (`development`/`production`) |

---

## 10. API Reference

Base URL: `http://localhost:5000/api`

### Expenses

| Method | Endpoint | Description | Body |
|---|---|---|---|
| `GET` | `/expenses` | List all expenses | — |
| `GET` | `/expenses?category=Food` | Filter by category | — |
| `GET` | `/expenses?startDate=2026-01-01&endDate=2026-03-31` | Filter by date range | — |
| `POST` | `/expenses` | Create new expense | `{ amount, category, date, notes? }` |
| `GET` | `/expenses/:id` | Get single expense | — |
| `PUT` | `/expenses/:id` | Update expense | `{ amount?, category?, date?, notes? }` |
| `DELETE` | `/expenses/:id` | Delete expense | — |
| `GET` | `/expenses/categories` | Spending grouped by category | — |

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Returns API and database status |

### Example Requests

```bash
# Get all expenses
curl http://localhost:5000/api/expenses

# Create an expense
curl -X POST http://localhost:5000/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"amount": 250, "category": "Food & Dining", "date": "2026-03-17", "notes": "Lunch"}'

# Filter by category
curl "http://localhost:5000/api/expenses?category=Transportation"

# Delete an expense
curl -X DELETE http://localhost:5000/api/expenses/uuid-here

# Health check
curl http://localhost:5000/health
```

### Example Response

```json
// GET /api/expenses
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "amount": "250.00",
    "category": "Food & Dining",
    "date": "2026-03-17",
    "notes": "Lunch",
    "created_at": "2026-03-17T08:30:00.000Z",
    "updated_at": "2026-03-17T08:30:00.000Z"
  }
]
```

```json
// GET /health
{
  "status": "ok",
  "database": "connected"
}
```
