import type { FlightDataSource, FlightSearchParams, FlightSearchResult } from './data-source.js';
import type { Flight } from '../types.js';

/**
 * Fuente de datos ficticia. Solo para desarrollo y para sembrar el dashboard
 * sin depender de Google Flights. Los precios se generan de forma
 * determinista a partir de la ruta y la fecha, asi que son estables entre
 * ejecuciones y no se confunden con datos reales.
 */
export class MockFlightsDataSource implements FlightDataSource {
  readonly name = 'mock' as const;
  readonly isMock = true;

  private priceFor(origin: string, destination: string, date: string): number {
    const semilla = [...`${origin}${destination}${date}`].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const base = 4200 + (semilla % 8000);
    const variacion = ((semilla >> 3) % 500) - 250;
    return base + variacion;
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightSearchResult> {
    const price = this.priceFor(params.origin, params.destination, params.date);
    const vuelo: Flight = {
      price,
      currency: params.currency || 'MXN',
      flights: [
        {
          departure_airport: { code: params.origin, name: params.origin },
          arrival_airport: { code: params.destination, name: params.destination },
          departure_time: `${params.date}T06:00:00`,
          arrival_time: `${params.date}T21:30:00`,
          airline: 'MOCK',
          duration: 990,
        },
      ],
      total_duration: 990,
      airline: 'MOCK',
      type: 'One way' as const,
    };

    return {
      best_flights: [vuelo],
      other_flights: [],
      source: this.name,
    };
  }
}
