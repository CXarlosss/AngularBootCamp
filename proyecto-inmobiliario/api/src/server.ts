import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
const server = Fastify({ logger: true });

server.register(cors, {
  origin: true, // Allow all origins for dev
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
});

// Import routes
import { propertyRoutes } from './routes/properties';
import { portfolioRoutes } from './routes/portfolios';
import { projectsRoutes } from './routes/projects';

server.register(propertyRoutes, { prefix: '/api/properties' });
server.register(portfolioRoutes, { prefix: '/api/portfolios' });
server.register(projectsRoutes, { prefix: '/api/projects' });

server.get('/health', async () => {
  return { status: 'ok' };
});

const start = async () => {
  try {
    await server.listen({ port: 3000, host: '0.0.0.0' });
    console.log(`Server listening on http://localhost:3000`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
