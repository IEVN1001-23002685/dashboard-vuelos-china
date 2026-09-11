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
  const { GoogleFlightsDataSource } = await import('./google-flights.js');
  return new GoogleFlightsDataSource();
}
