import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../server';

// Helper to map Decimal fields to numbers for frontend compatibility
const mapPortfolio = (port: any) => ({
  ...port,
  properties: port.properties.map((pp: any) => ({
    ...pp,
    actualPurchasePrice: Number(pp.actualPurchasePrice),
    downPayment: Number(pp.downPayment),
    closingCosts: Number(pp.closingCosts),
    renovationCost: Number(pp.renovationCost),
    property: {
      ...pp.property,
      price: Number(pp.property.price),
      financials: {
        estimatedMonthlyRent: pp.property.estimatedMonthlyRent ? Number(pp.property.estimatedMonthlyRent) : null,
        operatingExpenses: pp.property.operatingExpenses ? Number(pp.property.operatingExpenses) : null,
      }
    }
  }))
});

export const portfolioRoutes: FastifyPluginAsync = async (server) => {
  // GET all portfolios
  server.get('/', async (request, reply) => {
    // For Phase 3, we just fetch all portfolios for the hardcoded user "demo@proptech.com"
    const user = await prisma.user.findUnique({ where: { email: 'demo@proptech.com' } });
    if (!user) return reply.code(404).send({ error: 'User not found' });

    let portfolios = await prisma.portfolio.findMany({
      where: { userId: user.id },
      include: {
        properties: {
          include: {
            property: true
          }
        }
      }
    });

    if (portfolios.length === 0) {
      // Create a default portfolio
      const created = await prisma.portfolio.create({
        data: {
          name: 'Mi Primer Portfolio',
          description: 'Portfolio de prueba autogenerado',
          userId: user.id,
          properties: {
            create: [
              {
                propertyId: 'prop-1',
                actualPurchasePrice: 450000,
                downPayment: 90000,
                closingCosts: 27000,
                renovationCost: 15000,
              },
              {
                propertyId: 'prop-2',
                actualPurchasePrice: 850000,
                downPayment: 170000,
                closingCosts: 51000,
                renovationCost: 0,
              }
            ]
          }
        },
        include: { properties: { include: { property: true } } }
      });
      portfolios = [created];
    }
    
    // Map properties to match frontend expectation (financials)
    return portfolios.map(mapPortfolio);
  });

  // POST create a new portfolio
  server.post<{ Body: { name: string; description?: string } }>('/', async (request, reply) => {
    const user = await prisma.user.findUnique({ where: { email: 'demo@proptech.com' } });
    if (!user) return reply.code(404).send({ error: 'User not found' });

    const portfolio = await prisma.portfolio.create({
      data: {
        name: request.body.name,
        description: request.body.description,
        userId: user.id
      },
      include: {
        properties: { include: { property: true } }
      }
    });

    return mapPortfolio(portfolio);
  });

  // GET single portfolio by id
  server.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const portfolio = await prisma.portfolio.findUnique({
      where: { id: request.params.id },
      include: {
        properties: {
          include: { property: true }
        }
      }
    });

    if (!portfolio) return reply.code(404).send({ error: 'Portfolio not found' });

    return mapPortfolio(portfolio);
  });

  // PUT update portfolio property (e.g. renovationCost)
  server.put<{ Params: { ppId: string }, Body: { renovationCost?: number; actualPurchasePrice?: number; downPayment?: number } }>('/properties/:ppId', async (request, reply) => {
    const { ppId } = request.params;
    const { renovationCost, actualPurchasePrice, downPayment } = request.body;

    const dataToUpdate: any = {};
    if (renovationCost !== undefined) dataToUpdate.renovationCost = renovationCost;
    if (actualPurchasePrice !== undefined) dataToUpdate.actualPurchasePrice = actualPurchasePrice;
    if (downPayment !== undefined) dataToUpdate.downPayment = downPayment;

    const updated = await prisma.portfolioProperty.update({
      where: { id: ppId },
      data: dataToUpdate,
      include: { property: true }
    });

    return {
      ...updated,
      actualPurchasePrice: Number(updated.actualPurchasePrice),
      downPayment: Number(updated.downPayment),
      closingCosts: Number(updated.closingCosts),
      renovationCost: Number(updated.renovationCost),
      property: {
        ...updated.property,
        price: Number(updated.property.price),
        financials: {
          estimatedMonthlyRent: updated.property.estimatedMonthlyRent ? Number(updated.property.estimatedMonthlyRent) : null,
          operatingExpenses: updated.property.operatingExpenses ? Number(updated.property.operatingExpenses) : null,
        }
      }
    };
  });

  // DELETE a portfolio
  server.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    await prisma.portfolio.delete({
      where: { id: request.params.id }
    });
    return { success: true };
  });

  // POST add a property to a portfolio
  server.post<{ Params: { id: string }, Body: { propertyId: string; actualPurchasePrice: number; downPayment: number; closingCosts?: number; renovationCost?: number } }>('/:id/properties', async (request, reply) => {
    const { id } = request.params;
    const { propertyId, actualPurchasePrice, downPayment, closingCosts = 0, renovationCost = 0 } = request.body;

    const newProperty = await prisma.portfolioProperty.create({
      data: {
        portfolioId: id,
        propertyId,
        actualPurchasePrice,
        downPayment,
        closingCosts,
        renovationCost
      },
      include: { property: true }
    });

    return {
      ...newProperty,
      actualPurchasePrice: Number(newProperty.actualPurchasePrice),
      downPayment: Number(newProperty.downPayment),
      closingCosts: Number(newProperty.closingCosts),
      renovationCost: Number(newProperty.renovationCost),
      property: {
        ...newProperty.property,
        price: Number(newProperty.property.price),
        financials: {
          estimatedMonthlyRent: newProperty.property.estimatedMonthlyRent ? Number(newProperty.property.estimatedMonthlyRent) : null,
          operatingExpenses: newProperty.property.operatingExpenses ? Number(newProperty.property.operatingExpenses) : null,
        }
      }
    };
  });

  // DELETE a property from a portfolio
  server.delete<{ Params: { ppId: string } }>('/properties/:ppId', async (request, reply) => {
    await prisma.portfolioProperty.delete({
      where: { id: request.params.ppId }
    });
    return { success: true };
  });
};
