import { properties as sharedProperties } from '../../../shared/src/data/properties';

export interface Property {
  id: string;
  title: string;
  price: number;
  rooms: number;
  sqm: number;
  neighborhood: string;
  lat: number;
  lng: number;
  image: string;
}

export const MOCK_PROPERTIES: Property[] = sharedProperties.map(p => ({
  id: p.id,
  title: p.title,
  price: p.price,
  rooms: p.bedrooms,
  sqm: p.surfaceArea,
  neighborhood: p.district || 'Centro',
  lat: p.location?.lat ?? (p as any).lat,
  lng: p.location?.lng ?? (p as any).lng,
  image: p.media.coverUrl || p.media.galleryUrls[0] || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'
}));
