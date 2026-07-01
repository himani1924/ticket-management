require('dotenv').config();

const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  databaseUrl: process.env.DATABASE_URL,
  defaultUserId: process.env.DEFAULT_USER_ID || '00000000-0000-0000-0000-000000000001',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
};

if (!config.databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required');
}

module.exports = config;
