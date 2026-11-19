import { PrismaClient } from '@prisma/client';
import { properties } from '../../shared/src/data/properties';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  const user = await prisma.user.upsert({
    where: { email: 'demo@proptech.com' },
    update: {},
    create: {
      email: 'demo@proptech.com',
      name: 'Demo Investor',
    },
  });

  console.log(`👤 User ensured: ${user.email}`);

  // Limpiar proyectos existentes (Cascada limpiará canvas, mortgage y renovation)
  await prisma.investmentProject.deleteMany({
    where: { userId: user.id }
  });

  console.log('🧹 Cleared existing demo projects.');

  // Seed Properties
  await prisma.property.deleteMany();
  for (const p of properties) {
    await prisma.property.create({
      data: {
        id: p.id,
        title: p.title,
        district: p.district,
        city: 'Madrid',
        price: p.price,
        sqm: p.surfaceArea,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        lat: p.location.lat,
        lng: p.location.lng,
        imageUrl: p.media.coverUrl || null,
        estimatedMonthlyRent: p.financials.estimatedMonthlyRent || null,
        operatingExpenses: p.financials.monthlyCommunityFees * 12 + p.financials.annualIbi + p.financials.annualInsurance || null
      }
    });
  }
  console.log('🏘️ Seeded static properties.');

  // Proyecto 1: Piso en Centro (Alta Rentabilidad, Reforma Media)
  const proj1 = await prisma.investmentProject.create({
    data: {
      userId: user.id,
      name: 'Piso Retiro 2 Hab',
      description: 'Oportunidad de reforma integral cerca del Parque del Retiro.',
      canvasBoards: {
        create: {
          version: 1,
          viewport: { stageScale: 1, stageX: 0, stageY: 0 },
          cards: [{ id: 'card-1', propertyId: 'prop-1', x: 100, y: 100, width: 340, height: 680, isDragging: false, zIndex: 1 }],
          notes: [{ id: 'note-1', text: 'Revisar fontanería urgente', x: 500, y: 100, color: 'emerald' }]
        }
      },
      mortgageScenarios: {
        create: {
          propertyPrice: 420000,
          downPayment: 126000,
          loanTermYears: 30,
          interestRate: 3.2,
          region: 'madrid',
          monthlyExpenses: 150,
          expectedRent: 2100
        }
      },
      renovationBudgets: {
        create: {
          qualityTier: 'premium',
          contingencyPct: 15,
          totalCapex: 45000,
          estimatedArv: 520000,
          items: []
        }
      }
    }
  });

  // Proyecto 2: Piso en Goya (Flip)
  const proj2 = await prisma.investmentProject.create({
    data: {
      userId: user.id,
      name: 'Goya Premium Flip',
      description: 'Compra para reforma de lujo y venta rápida.',
      canvasBoards: {
        create: {
          version: 1,
          viewport: { stageScale: 1, stageX: 0, stageY: 0 },
          cards: [{ id: 'card-2', propertyId: 'prop-2', x: 150, y: 150, width: 340, height: 680, isDragging: false, zIndex: 1 }],
          notes: []
        }
      },
      mortgageScenarios: {
        create: {
          propertyPrice: 650000,
          downPayment: 325000,
          loanTermYears: 15,
          interestRate: 2.8,
          region: 'madrid',
          monthlyExpenses: 200,
          expectedRent: 0
        }
      },
      renovationBudgets: {
        create: {
          qualityTier: 'luxury',
          contingencyPct: 10,
          totalCapex: 95000,
          estimatedArv: 890000,
          items: []
        }
      }
    }
  });

  console.log(`✅ Seeded Project 1: ${proj1.name}`);
  console.log(`✅ Seeded Project 2: ${proj2.name}`);
  console.log('🎉 Seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
