import type { DisruptionScenario } from './disruption'

export const newarkDisruption: DisruptionScenario = {
  startMinute: 18 * 60 + 30,
  cutoffMinute: 21 * 60 + 10,
  inbound: {
    id: 'LF201',
    origin: 'RDU',
    destination: 'EWR',
    aircraftId: 'LF-01',
    departureMinute: 17 * 60 + 10,
    scheduledArrivalMinute: 18 * 60 + 25,
    arrivalMinute: 19 * 60 + 25,
  },
  onward: {
    id: 'LF402',
    destination: 'BOS',
    scheduledDepartureMinute: 19 * 60,
    durationMinutes: 75,
    localPassengers: 80,
  },
  spareAircraftId: 'LF-02',
  connectingPassengers: 24,
  minimumTurnMinutes: 25,
  minimumConnectionMinutes: 20,
}
