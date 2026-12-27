import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { marketById, shortMarketName } from '../domain/catalog'
import type { MarketId, MarketLocation } from '../domain/types'

export interface Pin {
  location: MarketLocation
  /** The price, or a short reason there is none. */
  label: string
}

interface Props {
  pins: Pin[]
  selected: MarketId | null
  onSelect: (id: MarketId) => void
}

/** Below this zoom, markets in one city would sit on top of each other, so the city gets one pin. */
const MARKET_ZOOM = 13
const CLOSE_ZOOM = 16
const at = ({ latitude, longitude }: MarketLocation): L.LatLngTuple => [latitude, longitude]
const motion = () => ({ animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 1.2 })

export function MarketMap({ pins, selected, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const [close, setClose] = useState(false)
  const [tilesFailed, setTilesFailed] = useState(false)

  useEffect(() => {
    // Scrolling the page must not zoom the map by accident.
    const created = L.map(boxRef.current!, { scrollWheelZoom: false, zoomControl: false })
    L.control.zoom({ position: 'topright' }).addTo(created)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
      .on('tileerror', () => setTilesFailed(true))
      .on('tileload', () => setTilesFailed(false))
      .addTo(created)
    created.on('zoomend', () => setClose(created.getZoom() >= MARKET_ZOOM))
    setMap(created)
    return () => {
      created.remove()
      setMap(null)
    }
  }, [])

  const positions = JSON.stringify(pins.map((p) => at(p.location)))
  useEffect(() => {
    if (!map) return
    const place = pins.find((p) => p.location.marketId === selected)?.location
    // A new map has no position to fly from, so its first view is set directly.
    const isNew = map.getZoom() === undefined
    if (place && isNew) map.setView(at(place), CLOSE_ZOOM)
    else if (place) map.flyTo(at(place), CLOSE_ZOOM, motion())
    else map.fitBounds(L.latLngBounds(JSON.parse(positions)), { padding: [60, 60], ...motion() })
    // Prices change more often than places. Only a new place or selection should move the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selected, positions])

  useEffect(() => {
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    const add = (where: L.LatLngExpression, title: string, detail: string, isSelected: boolean, onClick: () => void) =>
      L.marker(where, { icon: pinIcon(title, detail, isSelected), zIndexOffset: isSelected ? 1000 : 0 })
        .on('click', onClick)
        .addTo(layer)

    const cityOf = (p: Pin) => marketById[p.location.marketId].city
    for (const city of new Set(pins.map(cityOf))) {
      const inCity = pins.filter((p) => cityOf(p) === city)
      if (!close && inCity.length > 1) {
        const bounds = L.latLngBounds(inCity.map((p) => at(p.location)))
        add(bounds.getCenter(), city, `${inCity.length} markets`, false, () =>
          map.flyToBounds(bounds, { padding: [80, 80], maxZoom: CLOSE_ZOOM, ...motion() }),
        )
        continue
      }
      for (const { location, label } of inCity) {
        const id = location.marketId
        add(at(location), shortMarketName(id), label, id === selected, () => onSelect(id))
      }
    }
    return () => {
      layer.remove()
    }
  }, [map, pins, close, selected, onSelect])

  return (
    <div className="panel relative isolate overflow-hidden">
      <div ref={boxRef} role="region" aria-label="Map of the markets" className="h-[46vh] min-h-72 lg:h-[34rem]" />
      {tilesFailed && (
        <p role="status" className="absolute inset-x-3 top-3 z-1000 mr-14 rounded-md bg-white p-3 text-sm shadow-md">
          The map picture did not load. Check your connection. The markets and their directions still work.
        </p>
      )}
    </div>
  )
}

function pinIcon(title: string, detail: string, isSelected: boolean) {
  const pin = document.createElement('div')
  pin.className = `pin ${isSelected ? 'pin-selected' : ''}`
  const name = document.createElement('span')
  name.textContent = title
  const price = document.createElement('strong')
  price.textContent = detail
  pin.append(name, ' ', price)
  return L.divIcon({ html: pin, className: 'pin-anchor', iconSize: [0, 0] })
}
