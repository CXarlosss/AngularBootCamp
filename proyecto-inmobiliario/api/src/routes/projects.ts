import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../server';
import { 
  CreateProjectSchema, 
  UpdateCanvasPayloadSchema, 
  UpdateMortgageScenarioSchema, 
  UpdateRenovationBudgetSchema 
} from '../schemas/ecosystem.schema';

export const projectsRoutes: FastifyPluginAsync = async (server) => {

  const DEMO_USER_EMAIL = 'demo@proptech.com';

  // GET /api/projects - List of projects
  server.get('/', async (request, reply) => {
    const user = await prisma.user.findUnique({ where: { email: DEMO_USER_EMAIL } });
    if (!user) return reply.code(404).send({ error: 'User not found' });

    const projects = await prisma.investmentProject.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' }
    });

    return projects;
  });

  // GET /api/projects/dashboard - Get all projects with full data for the REI dashboard
  server.get('/dashboard', async (request, reply) => {
    const user = await prisma.user.findUnique({ where: { email: DEMO_USER_EMAIL } });
    if (!user) return reply.code(404).send({ error: 'User not found' });

    const projects = await prisma.investmentProject.findMany({
      where: { userId: user.id },
      include: {
        canvasBoards: { orderBy: { version: 'desc' }, take: 1 },
        mortgageScenarios: { orderBy: { updatedAt: 'desc' }, take: 1 },
        renovationBudgets: { orderBy: { updatedAt: 'desc' }, take: 1 }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return projects.map(p => {
      // Intentar extraer el propertyId del primer card en el canvas
      let propertyId = null;
      if (p.canvasBoards[0] && p.canvasBoards[0].cards) {
        const cards = p.canvasBoards[0].cards as any[];
        if (cards.length > 0) propertyId = cards[0].propertyId;
      }
      
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        propertyId,
        mortgageScenario: p.mortgageScenarios[0] || null,
        renovationBudget: p.renovationBudgets[0] || null
      };
    });
  });

  // POST /api/projects - Create a new project
  server.post<{ Body: { name: string, description?: string } }>('/', async (request, reply) => {
    const user = await prisma.user.findUnique({ where: { email: DEMO_USER_EMAIL } });
    if (!user) return reply.code(404).send({ error: 'User not found' });

    const parseResult = CreateProjectSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: 'Invalid project payload',
        issues: parseResult.error.flatten(),
      });
    }

    const project = await prisma.investmentProject.create({
      data: {
        name: parseResult.data.name,
        description: parseResult.data.description,
        userId: user.id
      }
    });

    return reply.code(201).send(project);
  });

  // GET /api/projects/:id/full - Get the whole ecosystem data for a project
  server.get<{ Params: { id: string } }>('/:id/full', async (request, reply) => {
    const { id } = request.params;

    const project = await prisma.investmentProject.findUnique({
      where: { id },
      include: {
        canvasBoards: { orderBy: { version: 'desc' }, take: 1 },
        mortgageScenarios: { orderBy: { updatedAt: 'desc' }, take: 1 },
        renovationBudgets: { orderBy: { updatedAt: 'desc' }, take: 1 }
      }
    });

    if (!project) return reply.code(404).send({ error: 'Project not found' });

    return {
      project: { id: project.id, name: project.name, description: project.description },
      canvasBoard: project.canvasBoards[0] || null,
      mortgageScenario: project.mortgageScenarios[0] || null,
      renovationBudget: project.renovationBudgets[0] || null
    };
  });

  // PUT /api/projects/:id/canvas - Save canvas board state
  server.put<{ Params: { id: string }, Body: any }>('/:id/canvas', async (request, reply) => {
    const { id } = request.params;

    const parseResult = UpdateCanvasPayloadSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: 'Invalid canvas payload',
        issues: parseResult.error.flatten(),
      });
    }

    const payload = parseResult.data;

    // Check if project exists
    const project = await prisma.investmentProject.findUnique({ where: { id } });
    if (!project) return reply.code(404).send({ error: 'Project not found' });

    const currentCanvas = await prisma.canvasBoard.findFirst({
      where: { projectId: id },
      orderBy: { version: 'desc' }
    });

    if (currentCanvas && payload.version !== undefined && payload.version < currentCanvas.version) {
      return reply.code(409).send({
        error: 'Conflict: Canvas modified by another session',
        currentVersion: currentCanvas.version,
      });
    }

    const nextVersion = currentCanvas ? currentCanvas.version + 1 : 1;

    let canvasBoard;
    if (currentCanvas) {
      canvasBoard = await prisma.canvasBoard.update({
        where: { id: currentCanvas.id },
        data: {
          viewport: payload.viewport,
          cards: payload.cards,
          notes: payload.notes,
          version: nextVersion
        }
      });
    } else {
      canvasBoard = await prisma.canvasBoard.create({
        data: {
          projectId: id,
          viewport: payload.viewport,
          cards: payload.cards,
          notes: payload.notes,
          version: nextVersion
        }
      });
    }

    return { success: true, version: canvasBoard.version, id: canvasBoard.id };
  });

  // PUT /api/projects/:id/mortgage - Save mortgage scenario
  server.put<{ Params: { id: string }, Body: any }>('/:id/mortgage', async (request, reply) => {
    const { id } = request.params;

    const parseResult = UpdateMortgageScenarioSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: 'Invalid mortgage payload',
        issues: parseResult.error.flatten(),
      });
    }

    const payload = parseResult.data;

    const project = await prisma.investmentProject.findUnique({ where: { id } });
    if (!project) return reply.code(404).send({ error: 'Project not found' });

    const current = await prisma.mortgageScenario.findFirst({
      where: { projectId: id }
    });

    let scenario;
    if (current) {
      scenario = await prisma.mortgageScenario.update({
        where: { id: current.id },
        data: { ...payload }
      });
    } else {
      scenario = await prisma.mortgageScenario.create({
        data: { ...payload, projectId: id }
      });
    }

    return scenario;
  });

  // PUT /api/projects/:id/renovation - Save renovation budget
  server.put<{ Params: { id: string }, Body: any }>('/:id/renovation', async (request, reply) => {
    const { id } = request.params;

    const parseResult = UpdateRenovationBudgetSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.code(400).send({
        error: 'Invalid renovation payload',
        issues: parseResult.error.flatten(),
      });
    }

    const payload = parseResult.data;

    const project = await prisma.investmentProject.findUnique({ where: { id } });
    if (!project) return reply.code(404).send({ error: 'Project not found' });

    const current = await prisma.renovationBudget.findFirst({
      where: { projectId: id }
    });

    let budget;
    if (current) {
      budget = await prisma.renovationBudget.update({
        where: { id: current.id },
        data: { ...payload }
      });
    } else {
      budget = await prisma.renovationBudget.create({
        data: { ...payload, projectId: id }
      });
    }

    return budget;
  });
};
