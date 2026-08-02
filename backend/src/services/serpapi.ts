import type { FlightDataSource, FlightSearchParams, FlightSearchResult } from './data-source.js';
import { config } from '../config.js';

export class SerpApiDataSource implements FlightDataSource {
  name = 'serpapi';

  async searchFlights(params: FlightSearchParams): Promise<FlightSearchResult> {
    if (!config.serpApiKey) {
      return this.mockResult(params);
    }

    const url = new URL('https://serpapi.com/search');
    url.searchParams.set('engine', 'google_flights');
    url.searchParams.set('departure_id', params.origin);
    url.searchParams.set('arrival_id', params.destination);
    url.searchParams.set('outbound_date', params.date);
    url.searchParams.set('currency', params.currency || 'MXN');
    url.searchParams.set('api_key', config.serpApiKey);

    const res = await fetch(url.toString());

    if (!res.ok) {
      throw new Error(`SerpAPI error: ${res.status}`);
    }

    const json = await res.json();
    return this.parseResponse(json);
  }

  private parseResponse(json: any): FlightSearchResult {
    const mapFlight = (f: any): any => ({
      price: f.price,
      currency: 'MXN',
      flights: (f.flights || []).map((seg: any) => ({
        departure_airport: { code: seg.departure_airport?.id || '', name: seg.departure_airport?.name || '' },
        arrival_airport: { code: seg.arrival_airport?.id || '', name: seg.arrival_airport?.name || '' },
        departure_time: seg.departure_time || '',
        arrival_time: seg.arrival_time || '',
        airline: seg.airline || '',
        duration: seg.duration || 0,
      })),
      total_duration: f.total_duration || 0,
      airline: f.flights?.[0]?.airline || '',
      type: f.type || 'One way',
    });

    return {
      best_flights: (json.best_flights || []).map(mapFlight),
      other_flights: (json.other_flights || []).map(mapFlight),
      source: this.name,
    };
  }

  private mockResult(params: FlightSearchParams): FlightSearchResult {
    const basePrice = 650 + Math.floor(Math.random() * 500);
    return {
      best_flights: [
        {
          price: basePrice,
          currency: 'MXN',
          flights: [
            {
              departure_airport: { code: params.origin, name: params.origin },
              arrival_airport: { code: 'DFW', name: 'Dallas/Fort Worth' },
              departure_time: '2026-09-15T05:00:00',
              arrival_time: '2026-09-15T10:00:00',
              airline: 'American Airlines',
              duration: 300,
            },
            {
              departure_airport: { code: 'DFW', name: 'Dallas/Fort Worth' },
              arrival_airport: { code: params.destination, name: params.destination },
              departure_time: '2026-09-15T12:00:00',
              arrival_time: '2026-09-16T07:00:00',
              airline: 'American Airlines',
              duration: 780,
            },
          ],
          total_duration: 1080,
          airline: 'American Airlines',
          type: 'One way',
        },
      ],
      other_flights: [],
      source: `${this.name} (mock)`,
    };
  }
}
