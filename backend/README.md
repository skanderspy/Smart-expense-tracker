# Expense Tracker Backend

This is the backend service for the Expense Tracker application, built with Node.js, Express, TypeScript, and PostgreSQL.

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)
- Docker and Docker Compose
- PostgreSQL (for local development)

## Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd expense-tracker/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Copy the `.env.example` file to `.env` and update the values as needed:
   ```bash
   cp .env.example .env
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

   The server will be available at `http://localhost:5000`

## Running with Docker

1. **Build and start the containers**
   ```bash
   docker-compose up --build
   ```

2. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - PostgreSQL: localhost:5432

## API Endpoints

- `GET /api/expenses` - Get all expenses
- `POST /api/expenses` - Create a new expense
- `GET /api/expenses/:id` - Get a single expense
- `PUT /api/expenses/:id` - Update an expense
- `DELETE /api/expenses/:id` - Delete an expense
- `GET /api/expenses/categories` - Get spending by category

## Database Migrations

- Run migrations:
  ```bash
  npm run migrate
  ```

- Rollback the latest migration:
  ```bash
  npm run migrate:rollback
  ```

## Development

- Lint code:
  ```bash
  npm run lint
  ```

- Build for production:
  ```bash
  npm run build
  ```

## License

This project is licensed under the MIT License.
