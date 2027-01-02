import { expect, test } from 'vitest'
import { simulateDisruption } from './disruption'
import { newarkDisruption } from './newark'

test('swapping the spare gets the local passengers to Boston on time', () => {
  const result = simulateDisruption(newarkDisruption, 'swap')

  expect(result.onward).toMatchObject({
    aircraftId: 'LF-02',
    departureMinute: 19 * 60,
    arrivalMinute: 20 * 60 + 15,
  })
  expect(result.clockMinute).toBe(21 * 60 + 10)
  expect(result.events).toEqual([
    { type: 'onward-departed', minute: 19 * 60 },
    { type: 'inbound-arrived', minute: 19 * 60 + 25 },
    { type: 'onward-arrived', minute: 20 * 60 + 15 },
    { type: 'cutoff-reached', minute: 21 * 60 + 10 },
  ])
  expect(result.passengers).toEqual({
    total: 104,
    localBoarded: 80,
    connectingBoarded: 0,
    missedConnection: 24,
    arrivedByCutoff: 80,
  })
})

test('holding for the inbound aircraft gets both groups to Boston by the cutoff', () => {
  const result = simulateDisruption(newarkDisruption, 'hold')

  expect(result.onward).toMatchObject({
    aircraftId: 'LF-01',
    departureMinute: 19 * 60 + 50,
    arrivalMinute: 21 * 60 + 5,
  })
  expect(result.clockMinute).toBe(21 * 60 + 10)
  expect(result.events.map((event) => event.type)).toEqual([
    'inbound-arrived', 'onward-departed', 'onward-arrived', 'cutoff-reached',
  ])
  expect(result.passengers).toEqual({
    total: 104,
    localBoarded: 80,
    connectingBoarded: 24,
    missedConnection: 0,
    arrivedByCutoff: 104,
  })
})

test('rejects assigning one aircraft to overlapping flights', () => {
  const doubleBookedScenario = {
    ...newarkDisruption,
    spareAircraftId: newarkDisruption.inbound.aircraftId,
  }

  expect(() => simulateDisruption(doubleBookedScenario, 'swap'))
    .toThrow('Aircraft LF-01 is double-booked on LF201 and LF402')
})

test('rejects swapping in the inbound aircraft before its minimum turn is complete', () => {
  const scenario = {
    ...newarkDisruption,
    spareAircraftId: newarkDisruption.inbound.aircraftId,
    onward: { ...newarkDisruption.onward, scheduledDepartureMinute: 19 * 60 + 30 },
  }

  expect(() => simulateDisruption(scenario, 'swap')).toThrow('minimum turn time')
})

test('allows a departure with the same aircraft exactly at the minimum turn time', () => {
  const scenario = {
    ...newarkDisruption,
    spareAircraftId: newarkDisruption.inbound.aircraftId,
    onward: { ...newarkDisruption.onward, scheduledDepartureMinute: 19 * 60 + 50 },
  }

  expect(simulateDisruption(scenario, 'swap').onward.departureMinute).toBe(19 * 60 + 50)
})

test('rejects starting the clock after the chosen onward departure', () => {
  const scenario = { ...newarkDisruption, startMinute: 19 * 60 + 10 }

  expect(() => simulateDisruption(scenario, 'swap'))
    .toThrow('Simulation starts after onward flight LF402 departs')
})

test('boards passengers when the clock starts at the held departure', () => {
  const result = simulateDisruption({ ...newarkDisruption, startMinute: 19 * 60 + 50 }, 'hold')

  expect(result.events[0]).toEqual({ type: 'onward-departed', minute: 19 * 60 + 50 })
  expect(result.passengers.arrivedByCutoff).toBe(104)
})

test('replaying the same decision gives the same timeline and score', () => {
  const originalScenario = structuredClone(newarkDisruption)
  const firstRun = simulateDisruption(newarkDisruption, 'swap')
  simulateDisruption(newarkDisruption, 'hold')

  expect(simulateDisruption(newarkDisruption, 'swap')).toEqual(firstRun)
  expect(newarkDisruption).toEqual(originalScenario)
})

test('rejects starting the clock after the cutoff', () => {
  const scenario = { ...newarkDisruption, startMinute: 19 * 60, cutoffMinute: 18 * 60 + 45 }

  expect(() => simulateDisruption(scenario, 'swap'))
    .toThrow('Simulation starts after the cutoff')
})

test('allows the cutoff to coincide with the start of the clock', () => {
  const cutoffMinute = newarkDisruption.startMinute
  const result = simulateDisruption({ ...newarkDisruption, cutoffMinute }, 'swap')

  expect(result.clockMinute).toBe(cutoffMinute)
  expect(result.events).toEqual([{ type: 'cutoff-reached', minute: cutoffMinute }])
  expect(result.passengers.arrivedByCutoff).toBe(0)
})

test('a cutoff before departure leaves connecting passengers waiting', () => {
  const cutoffMinute = 19 * 60 + 40
  const result = simulateDisruption({ ...newarkDisruption, cutoffMinute }, 'hold')

  expect(result.events).toEqual([
    { type: 'inbound-arrived', minute: 19 * 60 + 25 },
    { type: 'cutoff-reached', minute: cutoffMinute },
  ])
  expect(result.passengers).toEqual({
    total: 104,
    localBoarded: 0,
    connectingBoarded: 0,
    missedConnection: 0,
    arrivedByCutoff: 0,
  })
})

test('passengers still in the air at the cutoff do not count', () => {
  const cutoffMinute = 21 * 60 + 4
  const result = simulateDisruption({ ...newarkDisruption, cutoffMinute }, 'hold')

  expect(result.clockMinute).toBe(cutoffMinute)
  expect(result.events.at(-1)).toEqual({ type: 'cutoff-reached', minute: cutoffMinute })
  expect(result.passengers.connectingBoarded).toBe(24)
  expect(result.passengers.arrivedByCutoff).toBe(0)
})

test('passengers arriving exactly at the cutoff count', () => {
  const cutoffMinute = 21 * 60 + 5
  const result = simulateDisruption({ ...newarkDisruption, cutoffMinute }, 'hold')

  expect(result.events.slice(-2)).toEqual([
    { type: 'onward-arrived', minute: cutoffMinute },
    { type: 'cutoff-reached', minute: cutoffMinute },
  ])
  expect(result.passengers.arrivedByCutoff).toBe(104)
})
