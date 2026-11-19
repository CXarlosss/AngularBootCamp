import type { Property, AssetType } from '../models/types';

const cities = ['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Zaragoza', 'Málaga', 'Murcia'];
const assetTypes: AssetType[] = ['Residential', 'Commercial', 'Industrial'];

const generateMockProperties = (count: number): Property[] => {
  const properties: Property[] = [];
  
  for (let i = 1; i <= count; i++) {
    const assetType = assetTypes[Math.floor(Math.random() * assetTypes.length)];
    const city = cities[Math.floor(Math.random() * cities.length)];
    const purchasePrice = 100000 + Math.random() * 900000;
    const currentValue = purchasePrice * (1 + (Math.random() * 0.4)); // 0-40% appreciation
    
    // Rent based on type and value
    let rentYield = 0.04;
    if (assetType === 'Commercial') rentYield = 0.06;
    if (assetType === 'Industrial') rentYield = 0.08;
    
    const annualRent = currentValue * rentYield * (1 + (Math.random() * 0.2 - 0.1));
    const monthlyRent = annualRent / 12;
    const operatingExpenses = (annualRent * (0.15 + Math.random() * 0.15)) / 12;
    
    const downPayment = purchasePrice * 0.2; // 20% down
    const mortgageAmount = purchasePrice - downPayment;
    // Simple mortgage calc (approximate PMT)
    const rate = 0.04;
    const years = 30;
    const r = rate / 12;
    const n = years * 12;
    const mortgagePayment = mortgageAmount * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    
    properties.push({
      id: `prop-${i}`,
      name: `${assetType} - ${city} ${i}`,
      city,
      assetType,
      purchasePrice,
      currentValue,
      monthlyRent,
      operatingExpenses,
      vacancyRate: 2 + Math.random() * 8, // 2% to 10%
      mortgagePayment,
      downPayment,
    });
  }
  
  return properties;
};

export const mockProperties = generateMockProperties(500); // 500 records to test virtualization
