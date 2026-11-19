import { PropertySummary, ApiError, Portfolio, PortfolioProperty } from '../types';

export interface ApiClientConfig {
  baseUrl: string;
}

export class ApiClient {
  private baseUrl: string;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw { message: error.message || `HTTP ${response.status}`, code: 'FETCH_ERROR' } as ApiError;
    }

    return response.json();
  }

  // ── Properties ──
  async getProperties(filters?: {
    district?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    limit?: number;
  }): Promise<PropertySummary[]> {
    const params = new URLSearchParams();
    if (filters?.district) params.append('district', filters.district);
    if (filters?.minPrice) params.append('minPrice', String(filters.minPrice));
    if (filters?.maxPrice) params.append('maxPrice', String(filters.maxPrice));
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    
    const query = params.toString();
    return this.request<PropertySummary[]>(`/api/properties${query ? `?${query}` : ''}`);
  }

  async getPropertyById(id: string): Promise<PropertySummary> {
    return this.request<PropertySummary>(`/api/properties/${id}`);
  }

  // ── Portfolios (preparado para Fase 3) ──
  async getPortfolios(): Promise<Portfolio[]> {
    return this.request<Portfolio[]>('/api/portfolios');
  }

  async createPortfolio(data: { name: string; description?: string }): Promise<Portfolio> {
    return this.request<Portfolio>('/api/portfolios', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPortfolio(id: string): Promise<Portfolio> {
    return this.request<Portfolio>(`/api/portfolios/${id}`);
  }

  async updatePortfolioProperty(ppId: string, data: { renovationCost?: number; actualPurchasePrice?: number; downPayment?: number }): Promise<PortfolioProperty> {
    return this.request<PortfolioProperty>(`/api/portfolios/properties/${ppId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async addPortfolioProperty(portfolioId: string, data: { propertyId: string; actualPurchasePrice: number; downPayment: number; closingCosts?: number; renovationCost?: number }): Promise<PortfolioProperty> {
    return this.request<PortfolioProperty>(`/api/portfolios/${portfolioId}/properties`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async removePortfolioProperty(ppId: string): Promise<void> {
    return this.request<void>(`/api/portfolios/properties/${ppId}`, { method: 'DELETE' });
  }

  async deletePortfolio(id: string): Promise<void> {
    return this.request<void>(`/api/portfolios/${id}`, { method: 'DELETE' });
  }

  // ── Projects ──
  async getProjects(): Promise<any[]> {
    return this.request<any[]>('/api/projects');
  }

  async getProjectsDashboard(): Promise<any[]> {
    return this.request<any[]>('/api/projects/dashboard');
  }

  async createProject(data: { name: string; description?: string }): Promise<any> {
    return this.request<any>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getProjectFull(id: string): Promise<any> {
    return this.request<any>(`/api/projects/${id}/full`);
  }

  async updateProjectCanvas(id: string, payload: any): Promise<any> {
    return this.request<any>(`/api/projects/${id}/canvas`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async updateProjectMortgage(id: string, payload: any): Promise<any> {
    return this.request<any>(`/api/projects/${id}/mortgage`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async updateProjectRenovation(id: string, payload: any): Promise<any> {
    return this.request<any>(`/api/projects/${id}/renovation`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }
}

export const api = new ApiClient({
  baseUrl: typeof import.meta !== 'undefined' && import.meta.env?.PROD
    ? ''
    : 'http://localhost:3000',
});
