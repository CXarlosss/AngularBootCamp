"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canvasRoutes = void 0;
const server_1 = require("../server");
const canvasRoutes = async (server) => {
    // GET canvas state
    server.get('/', async (request, reply) => {
        // Para la demo, usamos el usuario hardcodeado
        const user = await server_1.prisma.user.findUnique({ where: { email: 'demo@proptech.com' } });
        if (!user)
            return reply.code(404).send({ error: 'User not found' });
        const canvasState = await server_1.prisma.canvasState.findFirst({
            where: { userId: user.id },
            orderBy: { updatedAt: 'desc' }
        });
        if (!canvasState) {
            return { stateJson: null };
        }
        return { stateJson: canvasState.stateJson };
    });
    // PUT update canvas state
    server.put('/', async (request, reply) => {
        const user = await server_1.prisma.user.findUnique({ where: { email: 'demo@proptech.com' } });
        if (!user)
            return reply.code(404).send({ error: 'User not found' });
        const { stateJson } = request.body;
        // Buscamos si ya tiene un estado
        const existing = await server_1.prisma.canvasState.findFirst({
            where: { userId: user.id }
        });
        if (existing) {
            const updated = await server_1.prisma.canvasState.update({
                where: { id: existing.id },
                data: { stateJson }
            });
            return { success: true, id: updated.id };
        }
        else {
            const created = await server_1.prisma.canvasState.create({
                data: {
                    userId: user.id,
                    stateJson
                }
            });
            return { success: true, id: created.id };
        }
    });
};
exports.canvasRoutes = canvasRoutes;
