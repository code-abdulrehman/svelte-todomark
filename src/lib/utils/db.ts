import pkg from 'pg';
const { Pool } = pkg;

export const pool = new Pool({
  user: 'postgres',          // your Postgres username
  host: 'localhost',         // your Postgres host
  database: 'todo_db',       // your DB name
  password: 'postgres',  // your DB password
  port: 5432,                // default Postgres port
});
