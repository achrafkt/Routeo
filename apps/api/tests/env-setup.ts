import { testDatabaseUrl } from './test-database.js';

process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_SECRET = 'secret-reserve-aux-tests-0123456789';
process.env.WEB_ORIGIN = 'http://localhost:3000';
process.env.NODE_ENV = 'test';
