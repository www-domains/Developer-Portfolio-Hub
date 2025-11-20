class PortfolioService {
    constructor(baseUrl) {
      if (!baseUrl) throw new Error('Missing Apps Script URL');
      this.baseUrl = baseUrl;
    }
  
    async fetchPortfolios(params = {}) {
      const query = new URLSearchParams(params).toString();
      const url = query ? `${this.baseUrl}?${query}` : this.baseUrl;
  
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Failed to fetch portfolios');
      return response.json();
    }
  }
  
  window.PortfolioService = PortfolioService;