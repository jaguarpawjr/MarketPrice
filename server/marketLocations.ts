import type { MarketLocation } from '../src/domain/types'

/**
 * Where each market is, looked up in OpenStreetMap on 27 December 2026. These rows seed the
 * database when it is first created. After that the database is what the app reads.
 * Location data © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright
 */
export const MARKET_LOCATIONS: (MarketLocation & { osmRef: string })[] = [
  { marketId: 'makola', latitude: 5.548074, longitude: -0.206932, osmRef: 'node/7514623108' },
  { marketId: 'kaneshie', latitude: 5.566221, longitude: -0.236507, osmRef: 'way/276981508' },
  { marketId: 'kejetia', latitude: 6.698663, longitude: -1.623016, osmRef: 'way/351926830' },
  {
    marketId: 'kumasi-central',
    latitude: 6.697855,
    longitude: -1.619066,
    note: 'OpenStreetMap shows this site under construction. Ask where traders are selling before you travel.',
    osmRef: 'way/437382990',
  },
  { marketId: 'techiman', latitude: 7.582466, longitude: -1.944737, osmRef: 'way/240463644' },
]
