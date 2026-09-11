import type { FlightDataSource, FlightSearchParams, FlightSearchResult } from './data-source.js';
import { FlightData, Passengers, createFilter, getFlightsFromFilter } from 'google-flights-ts';
import type { Flight } from '../types.js';

export class GoogleFlightsDataSource implements FlightDataSource {
  name = 'google_flights';

  async searchFlights(params: FlightSearchParams): Promise<FlightSearchResult> {
    const flightData = new FlightData({
      date: params.date,
      from_airport: params.origin,
      to_airport: params.destination,
      max_stops: 2,
    });

    const filter = createFilter({
      flight_data: [flightData],
      trip: 'one-way',
      passengers: new Passengers({ adults: 1 }),
      seat: 'economy',
    });

    let result;
    try {
      result = await getFlightsFromFilter(filter, {
        currency: 'MXN',
        mode: 'common',
        data_source: 'html',
      });
    } catch (err: any) {
      if (err.message?.includes('No flights found') || err.message?.includes('No options matching')) {
        return this.emptyResult();
      }
      throw err;
    }

    if (!result || !('flights' in result) || !result.flights || result.flights.length === 0) {
      return this.emptyResult();
    }

    return this.parseResponse(result);
  }

  private parsePrice(priceStr: string): number {
    const cleaned = priceStr.replace(/[^0-9]/g, '');
    return parseInt(cleaned, 10) || 0;
  }

  private parseDuration(durationStr: string): number {
    const hours = durationStr.match(/(\d+)\s*hr/);
    const minutes = durationStr.match(/(\d+)\s*min/);
    return (hours ? parseInt(hours[1], 10) * 60 : 0) + (minutes ? parseInt(minutes[1], 10) : 0);
  }

  private parseResponse(result: any): FlightSearchResult {
    const flights: Flight[] = (result.flights || []).map((f: any) => ({
      price: this.parsePrice(f.price || '0'),
      currency: 'MXN',
      flights: [{
        departure_airport: { code: '', name: f.name || '' },
        arrival_airport: { code: '', name: '' },
        departure_time: f.departure || '',
        arrival_time: f.arrival || '',
        airline: f.name || '',
        duration: this.parseDuration(f.duration || ''),
      }],
      total_duration: this.parseDuration(f.duration || ''),
      airline: f.name || '',
      type: 'One way' as const,
    }));

    const sorted = flights.sort((a, b) => a.price - b.price);

    return {
      best_flights: sorted.slice(0, 5),
      other_flights: sorted.slice(5),
      source: this.name,
    };
  }

  private emptyResult(): FlightSearchResult {
    return {
      best_flights: [],
      other_flights: [],
      source: this.name,
    };
  }
}
