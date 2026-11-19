export interface CatalogItem {
  id: string;
  name: string;
  category: 'material' | 'labor' | 'mixed';
  costType: 'per_sqm' | 'fixed';
  cost: number;
  imageUrl?: string;
}

export interface RoomItem {
  instanceId: string;
  catalogItemId: string;
}

export interface Room {
  id: string;
  name: string;
  sqm: number;
  baseLaborCost: number;
  items: RoomItem[];
}
