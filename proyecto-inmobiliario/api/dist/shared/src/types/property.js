"use strict";
// ═══════════════════════════════════════════════════════════
// CANÓNICO: Modelo de dominio de Property (fuente única de verdad)
// ═══════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.propertySummaryToDomain = propertySummaryToDomain;
// ═══════════════════════════════════════════════════════════
// Adaptador: DTO del API → modelo de dominio
// Rellena defaults razonables para campos que el API aún no expone.
// ═══════════════════════════════════════════════════════════
function propertySummaryToDomain(dto) {
    return {
        id: dto.id,
        title: dto.title,
        type: 'apartment', // TODO: exponer desde el API
        condition: 'good_condition', // TODO: exponer desde el API
        location: { lat: dto.lat, lng: dto.lng },
        address: '', // TODO: exponer desde el API
        district: dto.district,
        surfaceArea: dto.sqm,
        price: dto.price,
        pricePerSqm: Math.round(dto.price / dto.sqm),
        estimatedItp: Math.round(dto.price * 0.06), // TODO: usar ITP dinámico por CCAA
        bedrooms: dto.bedrooms,
        bathrooms: dto.bathrooms,
        hasElevator: false, // TODO: exponer desde el API
        hasTerrace: false, // TODO: exponer desde el API
        energyRating: 'D', // TODO: exponer desde el API
        financials: {
            estimatedMonthlyRent: dto.estimatedMonthlyRent ?? 0,
            monthlyCommunityFees: 0,
            annualIbi: 0,
            annualInsurance: 0,
            expectedGrossYield: 0,
            expectedNetYield: 0,
            historicalOccupancyRate: 0,
        },
        renovation: {
            estimatedCostMin: 0,
            estimatedCostMax: 0,
            suggestedScope: '',
            rooms: [],
        },
        media: {
            coverUrl: dto.imageUrl ?? '',
            floorPlanSvgUrl: '',
            galleryUrls: dto.imageUrl ? [dto.imageUrl] : [],
        },
    };
}
