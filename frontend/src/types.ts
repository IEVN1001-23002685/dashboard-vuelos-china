export interface Airport {
  code: string
  name: string
  city: string
  region: string | null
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
  type: string
}

export interface PriceSnapshot {
  scraped_at: string
  price: number
  currency: string
}

export interface PredictionPoint {
  ds: string
  yhat: number
  yhat_lower: number
  yhat_upper: number
}

export interface ExploreResult {
  origin: string
  destination: string
  price: number | null
  currency: string
}

export interface TopRoute {
  route_id: number
  origin: string
  destination: string
  price: number
  currency: string
  scraped_at: string
}
