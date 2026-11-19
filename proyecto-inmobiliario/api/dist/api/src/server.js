"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const client_1 = require("@prisma/client");
exports.prisma = new client_1.PrismaClient();
const server = (0, fastify_1.default)({ logger: true });
server.register(cors_1.default, {
    origin: true, // Allow all origins for dev
});
// Import routes
const properties_1 = require("./routes/properties");
const portfolios_1 = require("./routes/portfolios");
const canvas_1 = require("./routes/canvas");
server.register(properties_1.propertyRoutes, { prefix: '/api/properties' });
server.register(portfolios_1.portfolioRoutes, { prefix: '/api/portfolios' });
server.register(canvas_1.canvasRoutes, { prefix: '/api/canvas' });
server.get('/health', async () => {
    return { status: 'ok' };
});
const start = async () => {
    try {
        await server.listen({ port: 3000, host: '0.0.0.0' });
        console.log(`Server listening on http://localhost:3000`);
    }
    catch (err) {
        server.log.error(err);
        process.exit(1);
    }
};
start();
