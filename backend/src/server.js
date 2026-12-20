import 'dotenv/config';
import app from './app.js';
import { pool } from './db/db.js';

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

function shutdown(signal) {
  console.log(`Shutting down the server on ${signal}`);
  server.close(() => {
    pool.end().finally(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
