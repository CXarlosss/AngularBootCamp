import { Property, PropertyType, PropertyCondition, RoomBreakdown, RoomName, EnergyRating } from '../types/property';

interface BaseProperty {
  id: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  type: PropertyType;
  condition: PropertyCondition;
  surfaceArea: number;
  price: number;
  bedrooms: number;
  bathrooms: number;
  hasElevator: boolean;
  hasTerrace: boolean;
  energyRating: EnergyRating;
  estimatedMonthlyRent: number;
}

const baseProperties: BaseProperty[] = [
  // 35 properties across Chamberí, Salamanca, Arganzuela, Tetuán, Centro, Chamartín, Retiro
  // Chamberí
  { id: 'prop-1', district: 'Chamberí', address: 'Calle de Trafalgar, 15', lat: 40.4323, lng: -3.7008, type: 'apartment', condition: 'good_condition', surfaceArea: 85, price: 450000, bedrooms: 2, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'C', estimatedMonthlyRent: 1600 },
  { id: 'prop-2', district: 'Chamberí', address: 'Calle de Fuencarral, 120', lat: 40.4300, lng: -3.7025, type: 'penthouse', condition: 'brand_new', surfaceArea: 120, price: 850000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'A', estimatedMonthlyRent: 2500 },
  { id: 'prop-3', district: 'Chamberí', address: 'Calle de Ponzano, 45', lat: 40.4385, lng: -3.6983, type: 'apartment', condition: 'needs_renovation', surfaceArea: 65, price: 280000, bedrooms: 1, bathrooms: 1, hasElevator: false, hasTerrace: false, energyRating: 'E', estimatedMonthlyRent: 1100 },
  { id: 'prop-4', district: 'Chamberí', address: 'Plaza de Olavide, 4', lat: 40.4328, lng: -3.7003, type: 'apartment', condition: 'tear_down', surfaceArea: 110, price: 380000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'F', estimatedMonthlyRent: 1800 },
  { id: 'prop-5', district: 'Chamberí', address: 'Calle de Almagro, 10', lat: 40.4308, lng: -3.6922, type: 'duplex', condition: 'brand_new', surfaceArea: 200, price: 1500000, bedrooms: 4, bathrooms: 3, hasElevator: true, hasTerrace: false, energyRating: 'B', estimatedMonthlyRent: 4000 },
  // Salamanca
  { id: 'prop-6', district: 'Salamanca', address: 'Calle de Serrano, 45', lat: 40.4265, lng: -3.6875, type: 'apartment', condition: 'good_condition', surfaceArea: 150, price: 1200000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'D', estimatedMonthlyRent: 3500 },
  { id: 'prop-7', district: 'Salamanca', address: 'Calle de Velázquez, 80', lat: 40.4312, lng: -3.6828, type: 'penthouse', condition: 'needs_renovation', surfaceArea: 90, price: 650000, bedrooms: 2, bathrooms: 1, hasElevator: true, hasTerrace: true, energyRating: 'E', estimatedMonthlyRent: 2000 },
  { id: 'prop-8', district: 'Salamanca', address: 'Calle de Goya, 30', lat: 40.4248, lng: -3.6821, type: 'apartment', condition: 'tear_down', surfaceArea: 130, price: 780000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'G', estimatedMonthlyRent: 2600 },
  { id: 'prop-9', district: 'Salamanca', address: 'Calle de Ayala, 50', lat: 40.4278, lng: -3.6792, type: 'studio', condition: 'brand_new', surfaceArea: 40, price: 350000, bedrooms: 1, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'B', estimatedMonthlyRent: 1300 },
  { id: 'prop-10', district: 'Salamanca', address: 'Calle de Hermosilla, 100', lat: 40.4255, lng: -3.6725, type: 'apartment', condition: 'good_condition', surfaceArea: 110, price: 820000, bedrooms: 2, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'C', estimatedMonthlyRent: 2200 },
  // Arganzuela
  { id: 'prop-11', district: 'Arganzuela', address: 'Paseo de la Chopera, 14', lat: 40.3952, lng: -3.6983, type: 'apartment', condition: 'brand_new', surfaceArea: 95, price: 520000, bedrooms: 2, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'A', estimatedMonthlyRent: 1700 },
  { id: 'prop-12', district: 'Arganzuela', address: 'Calle de Embajadores, 120', lat: 40.3980, lng: -3.6948, type: 'apartment', condition: 'needs_renovation', surfaceArea: 75, price: 290000, bedrooms: 2, bathrooms: 1, hasElevator: false, hasTerrace: false, energyRating: 'E', estimatedMonthlyRent: 1100 },
  { id: 'prop-13', district: 'Arganzuela', address: 'Calle de Méndez Álvaro, 55', lat: 40.3975, lng: -3.6820, type: 'penthouse', condition: 'good_condition', surfaceArea: 130, price: 680000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'C', estimatedMonthlyRent: 2100 },
  { id: 'prop-14', district: 'Arganzuela', address: 'Calle de Acacias, 30', lat: 40.4035, lng: -3.7082, type: 'studio', condition: 'tear_down', surfaceArea: 45, price: 180000, bedrooms: 1, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'G', estimatedMonthlyRent: 850 },
  { id: 'prop-15', district: 'Arganzuela', address: 'Paseo de las Delicias, 80', lat: 40.3965, lng: -3.6925, type: 'apartment', condition: 'good_condition', surfaceArea: 105, price: 450000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'D', estimatedMonthlyRent: 1500 },
  // Tetuán
  { id: 'prop-16', district: 'Tetuán', address: 'Calle de Bravo Murillo, 200', lat: 40.4578, lng: -3.7012, type: 'apartment', condition: 'needs_renovation', surfaceArea: 70, price: 240000, bedrooms: 2, bathrooms: 1, hasElevator: false, hasTerrace: false, energyRating: 'E', estimatedMonthlyRent: 950 },
  { id: 'prop-17', district: 'Tetuán', address: 'Calle de Orense, 25', lat: 40.4485, lng: -3.6945, type: 'apartment', condition: 'brand_new', surfaceArea: 140, price: 890000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'B', estimatedMonthlyRent: 2600 },
  { id: 'prop-18', district: 'Tetuán', address: 'Calle de Sor Ángela de la Cruz, 10', lat: 40.4592, lng: -3.6948, type: 'duplex', condition: 'good_condition', surfaceArea: 160, price: 950000, bedrooms: 4, bathrooms: 3, hasElevator: true, hasTerrace: true, energyRating: 'C', estimatedMonthlyRent: 2800 },
  { id: 'prop-19', district: 'Tetuán', address: 'Calle de Marqués de Viana, 40', lat: 40.4605, lng: -3.7032, type: 'apartment', condition: 'tear_down', surfaceArea: 85, price: 210000, bedrooms: 2, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'F', estimatedMonthlyRent: 900 },
  { id: 'prop-20', district: 'Tetuán', address: 'Calle de Infanta Mercedes, 80', lat: 40.4618, lng: -3.6955, type: 'penthouse', condition: 'brand_new', surfaceArea: 100, price: 620000, bedrooms: 2, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'A', estimatedMonthlyRent: 1900 },
  // Centro
  { id: 'prop-21', district: 'Centro', address: 'Calle Mayor, 50', lat: 40.4158, lng: -3.7095, type: 'apartment', condition: 'good_condition', surfaceArea: 110, price: 650000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'D', estimatedMonthlyRent: 2200 },
  { id: 'prop-22', district: 'Centro', address: 'Calle de Fuencarral, 35', lat: 40.4225, lng: -3.7008, type: 'studio', condition: 'brand_new', surfaceArea: 50, price: 380000, bedrooms: 1, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'C', estimatedMonthlyRent: 1400 },
  { id: 'prop-23', district: 'Centro', address: 'Plaza de Cascorro, 10', lat: 40.4102, lng: -3.7065, type: 'apartment', condition: 'needs_renovation', surfaceArea: 80, price: 340000, bedrooms: 2, bathrooms: 1, hasElevator: false, hasTerrace: false, energyRating: 'E', estimatedMonthlyRent: 1250 },
  { id: 'prop-24', district: 'Centro', address: 'Calle de Atocha, 90', lat: 40.4115, lng: -3.6985, type: 'apartment', condition: 'tear_down', surfaceArea: 140, price: 520000, bedrooms: 4, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'G', estimatedMonthlyRent: 2000 },
  { id: 'prop-25', district: 'Centro', address: 'Gran Vía, 45', lat: 40.4208, lng: -3.7055, type: 'penthouse', condition: 'good_condition', surfaceArea: 120, price: 980000, bedrooms: 2, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'C', estimatedMonthlyRent: 3000 },
  // Chamartín
  { id: 'prop-26', district: 'Chamartín', address: 'Paseo de la Castellana, 150', lat: 40.4572, lng: -3.6895, type: 'apartment', condition: 'brand_new', surfaceArea: 200, price: 1600000, bedrooms: 4, bathrooms: 3, hasElevator: true, hasTerrace: true, energyRating: 'B', estimatedMonthlyRent: 4500 },
  { id: 'prop-27', district: 'Chamartín', address: 'Calle de Príncipe de Vergara, 210', lat: 40.4515, lng: -3.6782, type: 'apartment', condition: 'good_condition', surfaceArea: 130, price: 850000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'C', estimatedMonthlyRent: 2400 },
  { id: 'prop-28', district: 'Chamartín', address: 'Calle de Corazón de María, 40', lat: 40.4435, lng: -3.6658, type: 'penthouse', condition: 'needs_renovation', surfaceArea: 110, price: 580000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'E', estimatedMonthlyRent: 1800 },
  { id: 'prop-29', district: 'Chamartín', address: 'Calle de Clara del Rey, 30', lat: 40.4462, lng: -3.6715, type: 'apartment', condition: 'tear_down', surfaceArea: 90, price: 390000, bedrooms: 2, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'F', estimatedMonthlyRent: 1400 },
  { id: 'prop-30', district: 'Chamartín', address: 'Avenida de Pío XII, 15', lat: 40.4635, lng: -3.6775, type: 'duplex', condition: 'good_condition', surfaceArea: 180, price: 1250000, bedrooms: 4, bathrooms: 3, hasElevator: true, hasTerrace: true, energyRating: 'D', estimatedMonthlyRent: 3400 },
  // Retiro
  { id: 'prop-31', district: 'Retiro', address: 'Calle de Ibiza, 25', lat: 40.4182, lng: -3.6765, type: 'apartment', condition: 'good_condition', surfaceArea: 100, price: 720000, bedrooms: 2, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'D', estimatedMonthlyRent: 2100 },
  { id: 'prop-32', district: 'Retiro', address: 'Avenida de Menéndez Pelayo, 15', lat: 40.4165, lng: -3.6805, type: 'penthouse', condition: 'brand_new', surfaceArea: 140, price: 1400000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: true, energyRating: 'A', estimatedMonthlyRent: 3800 },
  { id: 'prop-33', district: 'Retiro', address: 'Calle del Doctor Castelo, 40', lat: 40.4205, lng: -3.6742, type: 'apartment', condition: 'needs_renovation', surfaceArea: 85, price: 490000, bedrooms: 2, bathrooms: 1, hasElevator: true, hasTerrace: false, energyRating: 'E', estimatedMonthlyRent: 1500 },
  { id: 'prop-34', district: 'Retiro', address: 'Calle de Narváez, 60', lat: 40.4218, lng: -3.6735, type: 'apartment', condition: 'tear_down', surfaceArea: 110, price: 540000, bedrooms: 3, bathrooms: 2, hasElevator: true, hasTerrace: false, energyRating: 'G', estimatedMonthlyRent: 1700 },
  { id: 'prop-35', district: 'Retiro', address: 'Calle de Alfonso XII, 30', lat: 40.4125, lng: -3.6875, type: 'duplex', condition: 'good_condition', surfaceArea: 220, price: 2100000, bedrooms: 4, bathrooms: 4, hasElevator: true, hasTerrace: true, energyRating: 'C', estimatedMonthlyRent: 5000 },
];

const round2 = (num: number): number => Math.round(num * 100) / 100;
const round0 = (num: number): number => Math.round(num);

const calculateRenovationBudget = (condition: PropertyCondition, sqm: number) => {
  switch (condition) {
    case 'brand_new':
      return { min: 0, max: 0, scope: 'No renovation needed' };
    case 'good_condition':
      return { min: round0(sqm * 150), max: round0(sqm * 300), scope: 'Cosmetic updates, painting, minor repairs' };
    case 'needs_renovation':
      return { min: round0(sqm * 450), max: round0(sqm * 700), scope: 'Kitchen, bathrooms, flooring, and electrical updates' };
    case 'tear_down':
      return { min: round0(sqm * 800), max: round0(sqm * 1200), scope: 'Full gut renovation including plumbing, electrical, and layout changes' };
  }
};

const generateRooms = (sqm: number, bedrooms: number, bathrooms: number, condition: PropertyCondition): RoomBreakdown[] => {
  const rooms: RoomBreakdown[] = [];
  let remainingSqm = sqm;

  // Living Room ~ 30%
  const livingSqm = round2(sqm * 0.30);
  rooms.push({ id: crypto.randomUUID(), name: 'living_room', surfaceArea: livingSqm, condition });
  remainingSqm -= livingSqm;

  // Kitchen ~ 15%
  const kitchenSqm = round2(sqm * 0.15);
  rooms.push({ id: crypto.randomUUID(), name: 'kitchen', surfaceArea: kitchenSqm, condition });
  remainingSqm -= kitchenSqm;

  // Master Bedroom ~ 15%
  if (bedrooms > 0) {
    const masterBedSqm = round2(sqm * 0.15);
    rooms.push({ id: crypto.randomUUID(), name: 'master_bedroom', surfaceArea: masterBedSqm, condition });
    remainingSqm -= masterBedSqm;
  }

  // Other Bedrooms (distribute 25% or remaining)
  for (let i = 1; i < bedrooms; i++) {
    const bedSqm = round2((sqm * 0.25) / (bedrooms - 1));
    rooms.push({ id: crypto.randomUUID(), name: 'bedroom', surfaceArea: bedSqm, condition });
    remainingSqm -= bedSqm;
  }

  // Bathrooms (distribute remaining ~ 15%)
  for (let i = 0; i < bathrooms; i++) {
    const bathSqm = round2((sqm * 0.15) / bathrooms);
    rooms.push({ id: crypto.randomUUID(), name: 'bathroom', surfaceArea: bathSqm, condition });
    remainingSqm -= bathSqm;
  }

  // Add any small discrepancy to living room
  if (remainingSqm > 0) {
    rooms[0].surfaceArea = round2(rooms[0].surfaceArea + remainingSqm);
  } else if (remainingSqm < 0) {
    rooms[0].surfaceArea = round2(Math.max(rooms[0].surfaceArea + remainingSqm, 5));
  }

  return rooms;
};

const COVER_IMAGES = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'
];

export const properties: Property[] = baseProperties.map((base, index) => {
  const pricePerSqm = round2(base.price / base.surfaceArea);
  const estimatedItp = round0(base.price * 0.06);
  
  const monthlyCommunityFees = round0(base.surfaceArea * 1.5);
  const annualIbi = round0(base.surfaceArea * 3.2);
  const annualInsurance = round0(150 + base.surfaceArea * 0.5);
  
  const renovation = calculateRenovationBudget(base.condition, base.surfaceArea);
  const avgRenovationCost = (renovation.min + renovation.max) / 2;
  
  const totalInvestment = base.price + estimatedItp + avgRenovationCost;
  
  const annualGrossIncome = base.estimatedMonthlyRent * 12 * 0.95; // 5% vacancy
  const expectedGrossYield = round2((annualGrossIncome / totalInvestment) * 100);
  
  const annualNetIncome = annualGrossIncome - (monthlyCommunityFees * 12) - annualIbi - annualInsurance;
  const expectedNetYield = round2((annualNetIncome / totalInvestment) * 100);
  
  const { lat, lng, ...restBase } = base;

  return {
    ...restBase,
    location: { lat, lng },
    title: `${base.type.charAt(0).toUpperCase() + base.type.slice(1)} in ${base.district}`,
    pricePerSqm,
    estimatedItp,
    financials: {
      estimatedMonthlyRent: base.estimatedMonthlyRent,
      monthlyCommunityFees,
      annualIbi,
      annualInsurance,
      expectedGrossYield,
      expectedNetYield,
      historicalOccupancyRate: 95,
    },
    renovation: {
      estimatedCostMin: renovation.min,
      estimatedCostMax: renovation.max,
      suggestedScope: renovation.scope,
      rooms: generateRooms(base.surfaceArea, base.bedrooms, base.bathrooms, base.condition),
    },
    media: {
      coverUrl: COVER_IMAGES[index % COVER_IMAGES.length],
      floorPlanSvgUrl: `https://placehold.co/800x600/1e293b/94a3b8?text=Plano+${base.id.toUpperCase()}`,
      galleryUrls: [
        COVER_IMAGES[(index + 1) % COVER_IMAGES.length],
        COVER_IMAGES[(index + 2) % COVER_IMAGES.length],
        COVER_IMAGES[(index + 3) % COVER_IMAGES.length],
      ]
    }
  };
});
