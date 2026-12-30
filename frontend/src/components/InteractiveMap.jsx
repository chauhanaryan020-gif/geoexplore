import { useEffect } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { ExternalLink, Heart, X } from 'lucide-react';
import { getCategoryColor } from '../constants/categories';
import WalkerIcon, { getWalkerSvgMarkup } from './WalkerIcon';

function createGpsIcon(walkingIcon = 'man') {
  return L.divIcon({
    className: '',
    html: `<div class="walker-gps-marker" title="${walkingIcon === 'woman' ? 'Woman' : 'Man'} walking marker">${getWalkerSvgMarkup(walkingIcon, '#ffffff', 20)}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -16],
  });
}

function createPlaceIcon(category, isSelected, isHighlighted) {
  const color = getCategoryColor(category);
  const size = isSelected ? 34 : isHighlighted ? 30 : 26;
  const ring = isSelected ? '3px solid #0f172a' : isHighlighted ? '3px solid #0d9488' : '2.5px solid #ffffff';
  return L.divIcon({
    className: '',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      background:${color};
      border:${ring};
      box-shadow:0 3px 10px rgba(15,23,42,0.32);
      display:flex;
      align-items:center;
      justify-content:center;
    "><span style="transform:rotate(45deg);color:#fff;font-size:11px;font-weight:700;">${(category || 'P')[0].toUpperCase()}</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

function MapViewportSync({ center, selectedPlace, routeCoords }) {
  const map = useMap();

  useEffect(() => {
    if (routeCoords && routeCoords.length > 1) {
      const bounds = L.latLngBounds(routeCoords);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
      return;
    }
    if (selectedPlace) {
      map.panTo([selectedPlace.latitude, selectedPlace.longitude], { animate: true });
    }
  }, [selectedPlace, routeCoords, map]);

  useEffect(() => {
    if (!selectedPlace && (!routeCoords || routeCoords.length === 0)) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center.lat, center.lng, selectedPlace, routeCoords, map]);

  return null;
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function InteractiveMap({
  center,
  radiusKm,
  places,
  highlightedIds = [],
  selectedPlace,
  routeInfo,
  walkingIcon = 'man',
  onSelectPlace,
  onNavigatePlace,
  onToggleFavorite,
  onClearRoute,
  onMapClick,
}) {
  const gpsIcon = createGpsIcon(walkingIcon);

  return (
    <div className="map-stage">
      <div className="map-overlay-top">
        <div className="map-hint-pill">
          <span>Click anywhere on the map to relocate your GPS pin</span>
        </div>

        {routeInfo && (
          <div className="nav-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                <WalkerIcon variant={walkingIcon} size={17} color="#0d9488" />
                <span>Walk to {routeInfo.destination.name}</span>
              </div>
              <button className="btn btn-sm" onClick={onClearRoute} aria-label="Close navigation">
                <X size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 12, fontSize: '0.8rem', color: '#0f766e', fontWeight: 600 }}>
              <span>Distance: {routeInfo.distanceKm} km</span>
              <span>Walk ETA: ~{routeInfo.durationMin} min</span>
              <span>({routeInfo.mode})</span>
            </div>

            {routeInfo.steps.length > 0 && (
              <ol className="nav-steps">
                {routeInfo.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            )}

            <a
              className="btn btn-primary btn-sm"
              href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${center.lat}%2C${center.lng}%3B${routeInfo.destination.latitude}%2C${routeInfo.destination.longitude}`}
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} /> Open Walking Route in OSM
            </a>
          </div>
        )}
      </div>

      <MapContainer center={[center.lat, center.lng]} zoom={13} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportSync
          center={center}
          selectedPlace={selectedPlace}
          routeCoords={routeInfo?.coordinates}
        />
        <MapClickHandler onMapClick={onMapClick} />

        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{
            color: '#0d9488',
            fillColor: '#14b8a6',
            fillOpacity: 0.08,
            weight: 1.5,
            dashArray: '6 6',
          }}
        />

        <Marker position={[center.lat, center.lng]} icon={gpsIcon}>
          <Popup>
            <strong>Your GPS Location</strong> ({walkingIcon === 'woman' ? 'Woman' : 'Man'} Walker)
            <br />
            {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
          </Popup>
        </Marker>

        {routeInfo?.coordinates?.length > 1 && (
          <Polyline
            positions={routeInfo.coordinates}
            pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.85, dashArray: '8 8' }}
          />
        )}

        {places.map((place) => {
          const isSelected = selectedPlace?.id === place.id;
          const isHighlighted = highlightedIds.includes(place.id);
          return (
            <Marker
              key={place.id}
              position={[place.latitude, place.longitude]}
              icon={createPlaceIcon(place.category, isSelected, isHighlighted)}
              eventHandlers={{
                click: () => onSelectPlace(place),
              }}
            >
              <Popup>
                <div style={{ minWidth: 185 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4 }}>{place.name}</div>
                  <div style={{ fontSize: '0.77rem', color: '#475569', marginBottom: 8 }}>
                    {place.category} · {place.rating?.toFixed(1)}★
                    {place.distance_km !== undefined ? ` · ${place.distance_km} km` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => onSelectPlace(place)}
                    >
                      Details
                    </button>
                    {onToggleFavorite && (
                      <button
                        className="btn btn-sm"
                        onClick={() => onToggleFavorite(place.id)}
                        title={place.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                        aria-label={place.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Heart
                          size={13}
                          fill={place.is_favorite ? '#e11d48' : 'none'}
                          color={place.is_favorite ? '#e11d48' : '#475569'}
                        />
                      </button>
                    )}
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onNavigatePlace(place)}
                    >
                      Navigate
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
