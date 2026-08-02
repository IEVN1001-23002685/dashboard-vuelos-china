export interface Airport {
  code: string
  name: string
  city: string
  country: 'México' | 'China'
  region?: string
}

export interface FlightSegment {
  departure_airport: { code: string; name: string }
  arrival_airport: { code: string; name: string }
  departure_time: string
  arrival_time: string
  airline: string
  duration: number
}

export interface Flight {
  price: number
  currency: string
  flights: FlightSegment[]
  total_duration: number
  airline: string
  type: 'One way' | 'Round trip'
}

export interface PriceSnapshot {
  id?: number
  route_id: number
  price: number
  currency: string
  flights_json: string
  scraped_at: string
}

export interface Route {
  id: number
  origin: string
  destination: string
}

export interface ExploreRow {
  origin: string
  destination: string
  price: number | null
  currency: string
  scraped_at: string
}
