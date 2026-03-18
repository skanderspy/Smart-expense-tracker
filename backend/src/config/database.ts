import type { Knex } from 'knex';
import knex from 'knex';
import 'dotenv/config';

const environment = process.env.NODE_ENV || 'development';

// Shared database configuration
const baseConfig: Knex.Config = {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'expense_tracker',
  },
  migrations: {
    directory: './migrations',
    extension: 'ts',
  },
  seeds: {
    directory: './seeds',
  },
};

// Direct Knex configuration
const knexConfig: { [key: string]: Knex.Config } = {
  development: baseConfig,
  production: baseConfig,
};

// Ensure the environment exists in the config
if (!knexConfig[environment]) {
  throw new Error(`No database configuration found for environment: ${environment}`);
}

// Create the Knex instance
const db: Knex = knex(knexConfig[environment]);

// Log database connection status
db.raw('SELECT 1')
  .then(() => {
    console.log('Database connection successful');
  })
  .catch((err) => {
    console.error('Database connection failed:', err);
    process.exit(1);
  });

export default db;
