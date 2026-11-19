"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const properties_1 = require("../../shared/src/data/properties");
const prisma = new client_1.PrismaClient();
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
    for (const p of properties_1.properties) {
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
