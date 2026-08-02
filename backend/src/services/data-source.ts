import type { Flight } from '../types.js';
import { config } from '../config.js';

export interface FlightSearchParams {
  origin: string
  destination: string
  date: string
  currency?: string
}

export interface FlightSearchResult {
  best_flights: Flight[]
  other_flights: Flight[]
  source: string
}

export interface FlightDataSource {
  searchFlights(params: FlightSearchParams): Promise<FlightSearchResult>
  name: string
}

export async function getDataSource(): Promise<FlightDataSource> {
  switch (config.dataSource) {
    case 'google_flights': {
      const { GoogleFlightsDataSource } = await import('./google-flights.js');
      return new GoogleFlightsDataSource();
    }
    case 'serpapi': {
      const { SerpApiDataSource } = await import('./serpapi.js');
      return new SerpApiDataSource();
    }
    case 'sky_scrapper':
    default: {
      const { SkyScrapperDataSource } = await import('./sky-scrapper.js');
      return new SkyScrapperDataSource();
    }
  }
}
