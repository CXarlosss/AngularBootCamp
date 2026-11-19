import { PrismaClient } from '@prisma/client';
import { properties as sharedProperties } from '../../shared/src/data/properties';

const prisma = new PrismaClient();

async function main() {
  console.log(`Start seeding...`);
  
  // Minimal user for phase 1
  const user = await prisma.user.upsert({
    where: { email: 'demo@proptech.com' },
    update: {},
    create: {
      email: 'demo@proptech.com',
      name: 'PropTech Demo User',
    },
  });

  // Create a default Portfolio for the user
  const portfolio = await prisma.portfolio.create({
    data: {
      name: 'Alpha Portfolio',
      description: 'High yield properties in prime locations',
      userId: user.id,
      defaultScenario: 'base'
    }
  });

  // Create a default InvestmentProject for the user
  const project = await prisma.investmentProject.create({
    data: {
      name: 'Demo Project',
      description: 'Default project to test the unified ecosystem',
      userId: user.id,
    }
  });

  console.log(`Created portfolio: ${portfolio.id} and project: ${project.id}`);

  // We want to add some properties to the portfolio
  // We'll add the first 8 properties to simulate a diverse portfolio
  const propertiesToAddToPortfolio = sharedProperties.slice(0, 8);

  for (const p of sharedProperties) {
    const property = await prisma.property.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        title: p.title,
        district: p.district,
        city: 'Madrid',
        price: p.price,
        sqm: p.surfaceArea,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        yearBuilt: null,
        lat: p.location.lat,
        lng: p.location.lng,
        imageUrl: p.media.coverUrl,
        estimatedMonthlyRent: p.financials.estimatedMonthlyRent,
        operatingExpenses: p.financials.annualIbi + p.financials.annualInsurance + (p.financials.monthlyCommunityFees * 12)
      },
    });
    console.log(`Created property with id: ${property.id}`);
  }

  // Seed Portfolio Properties
  for (const p of propertiesToAddToPortfolio) {
    await prisma.portfolioProperty.create({
      data: {
        portfolioId: portfolio.id,
        propertyId: p.id,
        actualPurchasePrice: p.price,
        downPayment: p.price * 0.2, // 20% down
        closingCosts: p.price * 0.08, // 8% closing
        renovationCost: p.renovation?.estimatedCostMin || 0,
        purchaseDate: new Date(Date.now() - Math.random() * 10000000000), // Random past date
      }
    });
    console.log(`Added property ${p.id} to Portfolio`);
  }

  console.log(`Seeding finished.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
