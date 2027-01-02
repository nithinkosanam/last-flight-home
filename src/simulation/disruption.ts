export type DispatchDecision = 'swap' | 'hold'

export interface FlightMovement {
  readonly id: string
  readonly origin: string
  readonly destination: string
  readonly aircraftId: string
  readonly departureMinute: number
  readonly arrivalMinute: number
}

export interface DisruptionScenario {
  // All clock times are minutes on the same scenario clock, starting at midnight.
  readonly startMinute: number
  readonly cutoffMinute: number
  readonly inbound: FlightMovement & { readonly scheduledArrivalMinute: number }
  readonly onward: {
    readonly id: string
    readonly destination: string
    readonly scheduledDepartureMinute: number
    readonly durationMinutes: number
    readonly localPassengers: number
  }
  // The spare is ready at the inbound flight's destination.
  readonly spareAircraftId: string
  readonly connectingPassengers: number
  readonly minimumTurnMinutes: number
  readonly minimumConnectionMinutes: number
}

export interface SimulationEvent {
  readonly type: 'inbound-arrived' | 'onward-departed' | 'onward-arrived' | 'cutoff-reached'
  readonly minute: number
}

export interface SimulationResult {
  readonly clockMinute: number
  readonly onward: FlightMovement
  readonly events: readonly SimulationEvent[]
  readonly passengers: {
    readonly total: number
    readonly localBoarded: number
    readonly connectingBoarded: number
    readonly missedConnection: number
    readonly arrivedByCutoff: number
  }
}

export function simulateDisruption(
  scenario: DisruptionScenario,
  decision: DispatchDecision,
): SimulationResult {
  const { inbound, onward, connectingPassengers } = scenario
  const connectionReadyMinute = inbound.arrivalMinute + scenario.minimumConnectionMinutes
  const aircraftReadyMinute = inbound.arrivalMinute + scenario.minimumTurnMinutes
  const departureMinute = decision === 'swap'
    ? onward.scheduledDepartureMinute
    : Math.max(onward.scheduledDepartureMinute, aircraftReadyMinute, connectionReadyMinute)

  const onwardMovement: FlightMovement = {
    id: onward.id,
    origin: inbound.destination,
    destination: onward.destination,
    aircraftId: decision === 'swap' ? scenario.spareAircraftId : inbound.aircraftId,
    departureMinute,
    arrivalMinute: departureMinute + onward.durationMinutes,
  }

  if (
    inbound.aircraftId === onwardMovement.aircraftId
    && onwardMovement.departureMinute < inbound.arrivalMinute
    && inbound.departureMinute < onwardMovement.arrivalMinute
  ) {
    throw new Error(`Aircraft ${inbound.aircraftId} is double-booked on ${inbound.id} and ${onward.id}`)
  }

  const plannedEvents: SimulationEvent[] = [
    { type: 'inbound-arrived', minute: inbound.arrivalMinute },
    { type: 'onward-departed', minute: onwardMovement.departureMinute },
    { type: 'onward-arrived', minute: onwardMovement.arrivalMinute },
    // A flight arriving at the cutoff still counts.
    { type: 'cutoff-reached', minute: scenario.cutoffMinute },
  ]
  plannedEvents.sort((first, second) => first.minute - second.minute)

  const events: SimulationEvent[] = []
  let clockMinute = scenario.startMinute
  let localBoarded = 0
  let connectingBoarded = 0
  let missedConnection = 0
  let arrivedByCutoff = 0

  for (const event of plannedEvents) {
    if (event.minute < clockMinute) continue

    clockMinute = event.minute
    events.push(event)
    if (event.type === 'cutoff-reached') break

    if (event.type === 'onward-departed') {
      localBoarded = onward.localPassengers
      connectingBoarded = clockMinute >= connectionReadyMinute ? connectingPassengers : 0
      missedConnection = connectingPassengers - connectingBoarded
    } else if (event.type === 'onward-arrived') {
      arrivedByCutoff = localBoarded + connectingBoarded
    }
  }

  return {
    clockMinute,
    onward: onwardMovement,
    events,
    passengers: {
      total: onward.localPassengers + connectingPassengers,
      localBoarded,
      connectingBoarded,
      missedConnection,
      arrivedByCutoff,
    },
  }
}
