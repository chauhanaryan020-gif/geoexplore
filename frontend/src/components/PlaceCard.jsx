import { Heart, MapPin, Navigation, Sparkles, Star } from 'lucide-react';
import { formatPriceLevel, getCategoryColor } from '../constants/categories';

export default function PlaceCard({
  place,
  distanceKm,
  matchPercent,
  aiNote,
  isSelected,
  onSelect,
  onNavigate,
  onToggleFavorite,
}) {
  const effectiveDistance = distanceKm ?? place.distance_km;

  return (
    <article
      className={`place-card ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(place)}
    >
      <div className="place-card-top">
        <div>
          <h3 className="place-name">{place.name}</h3>
          <div className="place-meta" style={{ marginTop: 4 }}>
            <span
              className="cat-pill"
              style={{ backgroundColor: getCategoryColor(place.category) }}
            >
              {place.category}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 600 }}>
              <Star size={13} fill="#f59e0b" color="#f59e0b" />
              {Number(place.rating || 4).toFixed(2)}
            </span>
            {effectiveDistance !== undefined && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <MapPin size={13} />
                {effectiveDistance} km
              </span>
            )}
            <span>{formatPriceLevel(place.price_level)}</span>
          </div>
        </div>

        {matchPercent !== undefined && (
          <span className="match-badge">{matchPercent}% Match</span>
        )}
      </div>

      <p className="place-desc">{place.description}</p>

      {aiNote && (
        <div className="ai-reason-box">
          <Sparkles size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{aiNote}</span>
        </div>
      )}

      <div className="place-actions">
        <div className="tag-row">
          {(place.tags || []).slice(0, 3).map((tag) => (
            <span key={tag} className="mini-tag">
              #{tag}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-sm"
            onClick={() => onToggleFavorite(place.id)}
            title={place.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={place.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              size={14}
              fill={place.is_favorite ? '#e11d48' : 'none'}
              color={place.is_favorite ? '#e11d48' : '#475569'}
            />
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate(place)}
          >
            <Navigation size={13} /> Navigate
          </button>
        </div>
      </div>
    </article>
  );
}
