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
