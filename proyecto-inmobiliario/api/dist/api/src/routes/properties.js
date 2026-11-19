"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.propertyRoutes = void 0;
const server_1 = require("../server");
const propertyRoutes = async (server) => {
    server.get('/', async (request, reply) => {
        // Phase 1: Simple list of all properties
        const properties = await server_1.prisma.property.findMany();
        // We must map it back to the expected structure in frontend for now 
        // to maintain compatibility before Phase 2 refactor
        const mapped = properties.map(p => ({
            ...p,
            price: Number(p.price),
            financials: {
                estimatedMonthlyRent: p.estimatedMonthlyRent ? Number(p.estimatedMonthlyRent) : null,
                operatingExpenses: p.operatingExpenses ? Number(p.operatingExpenses) : null,
            },
            renovation: {
                condition: 'good', // Mocked as we didn't migrate this specifically, but keeping the shape
                estimatedCost: 0,
                rooms: []
            }
        }));
        return mapped;
    });
    server.get('/:id', async (request, reply) => {
        const { id } = request.params;
        const property = await server_1.prisma.property.findUnique({
            where: { id }
        });
        if (!property) {
            return reply.code(404).send({ error: 'Property not found' });
        }
        return {
            ...property,
            price: Number(property.price),
            financials: {
                estimatedMonthlyRent: property.estimatedMonthlyRent ? Number(property.estimatedMonthlyRent) : null,
                operatingExpenses: property.operatingExpenses ? Number(property.operatingExpenses) : null,
            },
            renovation: {
                condition: 'good',
                estimatedCost: 0,
                rooms: []
            }
        };
    });
};
exports.propertyRoutes = propertyRoutes;
