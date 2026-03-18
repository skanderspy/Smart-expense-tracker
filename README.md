# Smart Expense Tracker

A full-stack expense tracking application with React frontend, Express backend, and PostgreSQL database. Features persistent data storage across container instances.

## Architecture

- **Frontend**: React + TypeScript + Vite + TailwindCSS
- **Backend**: Express.js + TypeScript + Knex.js
- **Database**: PostgreSQL 13
- **Containerization**: Docker + Docker Compose

## Features

- ✅ Track expenses with categories, amounts, and notes
- ✅ View spending analytics and insights
- ✅ Filter expenses by date range and category
- ✅ **Persistent data storage** across container restarts
- ✅ RESTful API with full CRUD operations
- ✅ Responsive UI with modern design

## Prerequisites

- Node.js 18+ (for local development)
- Docker and Docker Compose (for containerized deployment)

## Quick Start with Docker

### 1. Start all services

```bash
docker-compose up -d
```

This will start:
- Frontend on http://localhost:3000
- Backend API on http://localhost:5000
- PostgreSQL database on port 5432

### 2. Access the application

Open your browser to http://localhost:3000

### 3. Stop services

```bash
docker-compose down
```

**Note**: Data persists in the `postgres_data` volume even after stopping containers.

### 4. Remove all data (including database)

```bash
docker-compose down -v
```

## Local Development

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend will run on http://localhost:5000

### Frontend Setup

```bash
npm install
npm run dev
```

The frontend will run on http://localhost:5173

### Environment Variables

Create a `.env` file in the root directory (see `.env.example`):

```env
VITE_API_URL=http://localhost:5000/api
```

## API Endpoints

### Expenses

- `GET /api/expenses` - Get all expenses (supports filtering)
- `GET /api/expenses/:id` - Get single expense
- `POST /api/expenses` - Create new expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense
- `GET /api/expenses/categories` - Get spending by category

### Health Check

- `GET /health` - Check API and database connectivity

## Data Persistence

The application uses PostgreSQL with Docker volumes for persistent storage:

- **Volume**: `postgres_data` stores all database data
- **Location**: Managed by Docker (typically in `/var/lib/docker/volumes/`)
- **Persistence**: Data survives container restarts and recreations
- **Backup**: Use `docker volume inspect postgres_data` to locate data

### Testing Persistence

1. Add some expenses through the UI
2. Stop containers: `docker-compose down`
3. Start containers: `docker-compose up -d`
4. Verify data is still present

## Troubleshooting

### Frontend can't connect to backend

- Check backend is running: `docker-compose logs backend`
- Verify API URL in browser console
- Ensure CORS is enabled in backend

### Database connection issues

- Check database logs: `docker-compose logs db`
- Verify environment variables in `docker-compose.yml`
- Run migrations: `docker-compose exec backend npm run migrate`

### Port conflicts

If ports 3000, 5000, or 5432 are in use, modify the port mappings in `docker-compose.yml`

## Project Structure

```
├── src/                    # Frontend source
│   ├── app/               # React components
│   ├── contexts/          # React contexts (DatabaseContext)
│   └── lib/               # API client and utilities
├── backend/               # Backend source
│   ├── src/
│   │   ├── config/       # Database configuration
│   │   ├── controllers/  # Request handlers
│   │   ├── models/       # Data models
│   │   └── routes/       # API routes
│   └── migrations/       # Database migrations
├── docker-compose.yml    # Docker orchestration
├── Dockerfile           # Frontend container
└── backend/Dockerfile   # Backend container
```

## Contributing

This project uses TypeScript for type safety and follows REST API best practices.

## License

See the original Figma project: https://www.figma.com/design/obEG4BXncD7R0auBrpIeJQ/Smart-Expense-Tracker-Website