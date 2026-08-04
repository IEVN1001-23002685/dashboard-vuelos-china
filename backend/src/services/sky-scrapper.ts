import type { FlightDataSource, FlightSearchParams, FlightSearchResult } from './data-source.js';
import type { Flight } from '../types.js';
import { config } from '../config.js';

export class SkyScrapperDataSource implements FlightDataSource {
  name = 'sky_scrapper';

  async searchFlights(params: FlightSearchParams): Promise<FlightSearchResult> {
    if (!config.rapidApiKey) {
      return this.mockResult(params);
    }

    const url = new URL('https://sky-scrapper.p.rapidapi.com/api/v1/flights/searchFlights');
    url.searchParams.set('originSkyId', params.origin);
    url.searchParams.set('destinationSkyId', params.destination);
    url.searchParams.set('date', params.date);
    url.searchParams.set('currency', params.currency || 'MXN');

    const res = await fetch(url.toString(), {
      headers: {
        'x-rapidapi-key': config.rapidApiKey,
        'x-rapidapi-host': 'sky-scrapper.p.rapidapi.com',
      },
    });

    if (!res.ok) {
      throw new Error(`Sky Scrapper API error: ${res.status}`);
    }

    const json = await res.json();
    return this.parseResponse(json, params);
  }

  private parseResponse(json: any, _params: FlightSearchParams): FlightSearchResult {
    const flights: Flight[] = (json.data?.itineraries || []).map((it: any) => ({
      price: it.price?.raw || 0,
      currency: it.price?.formatted?.match(/[A-Z]{3}/)?.[0] || 'MXN',
      flights: it.legs?.map((leg: any) => ({
        departure_airport: { code: leg.origin?.displayCode || '', name: leg.origin?.name || '' },
        arrival_airport: { code: leg.destination?.displayCode || '', name: leg.destination?.name || '' },
        departure_time: leg.departure || '',
        arrival_time: leg.arrival || '',
        airline: leg.carriers?.[0]?.name || '',
        duration: leg.durationInMinutes || 0,
      })) || [],
      total_duration: it.legs?.reduce((acc: number, l: any) => acc + (l.durationInMinutes || 0), 0) || 0,
      airline: it.legs?.[0]?.carriers?.[0]?.name || '',
      type: 'One way',
    }));

    return {
      best_flights: flights.slice(0, 3),
      other_flights: flights.slice(3),
      source: this.name,
    };
  }

  private mockResult(params: FlightSearchParams): FlightSearchResult {
    const basePrice = 600 + Math.floor(Math.random() * 400);
    return {
      best_flights: [
        {
          price: basePrice,
          currency: 'MXN',
          flights: [
            {
              departure_airport: { code: params.origin, name: params.origin },
              arrival_airport: { code: 'LAX', name: 'Los Angeles' },
              departure_time: '2026-09-15T06:00:00',
              arrival_time: '2026-09-15T09:00:00',
              airline: 'Aeromexico',
              duration: 240,
            },
            {
              departure_airport: { code: 'LAX', name: 'Los Angeles' },
              arrival_airport: { code: params.destination, name: params.destination },
              departure_time: '2026-09-15T11:00:00',
              arrival_time: '2026-09-16T06:00:00',
              airline: 'China Southern',
              duration: 720,
            },
          ],
          total_duration: 960,
          airline: 'Aeromexico',
          type: 'One way',
        },
      ],
      other_flights: [],
      source: `${this.name} (mock)`,
    };
  }
}
