import { useEffect, useState } from 'react';
import { Clock, Heart, MapPin, Navigation, Star, X } from 'lucide-react';
import { addReview, fetchPlaceDetail } from '../api/client';
import { formatPriceLevel, getCategoryColor } from '../constants/categories';
import { jsx } from 'react/jsx-runtime';

export default function PlaceDetailDrawer({
  place,
  user,
  onClose,
  onNavigate,
  onToggleFavorite,
  onRequireAuth,
  onReviewPosted,
}) {
  const [reviews, setReviews] = useState([]);
  const [detail, setDetail] = useState(place);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [vibeTag, setVibeTag] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDetail(place);
    if (!place?.id) return;
    let active = true;
    fetchPlaceDetail(place.id)
      .then((data) => {
        if (!active) return;
        setDetail((prev) => ({ ...prev, ...data.place }));
        setReviews(data.reviews || []);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [place]);

  if (!place) return null;

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const updated = await addReview(place.id, {
        rating,
        comment,
        vibe_tag: vibeTag.trim() || null,
      });
      setComment('');
      setVibeTag('');
      const refreshed = await fetchPlaceDetail(place.id);
      setDetail((prev) => ({
        ...prev,
        ...refreshed.place,
        rating: updated.rating,
        review_count: updated.review_count,
      }));
      setReviews(refreshed.reviews || []);
      onReviewPosted?.(place.id, updated.rating, updated.review_count);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  }


  if (!detail) return null;

  return (
    <aside className="drawer">
      <div className="drawer-header">
        {detail.image_url ? (
          <img className="drawer-hero" src={detail?.image_url || ''} alt={detail?.name || 'Place'} />
        ) : (
          <div className="drawer-hero" />
        )}
        <button className="drawer-close" onClick={onClose} aria-label="Close detail drawer">
          <X size={16} />
        </button>
      </div>

      <div className="drawer-body">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span
              className="cat-pill"
              style={{ backgroundColor: getCategoryColor(detail.category) }}
            >
              {detail.subcategory || detail.category}
            </span>
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
              {formatPriceLevel(detail.price_level)}
            </span>
            <span style={{ fontSize: '0.78rem', color: '#475569' }}>
              Best: {detail.best_time}
            </span>
          </div>
          <h2 style={{ margin: '4px 0', fontSize: '1.12rem' }}>{detail.name}</h2>
          <div className="place-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              {Number(detail.rating || 4).toFixed(2)} ({detail.review_count || 0})
            </span>
            {detail.distance_km !== undefined && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <MapPin size={13} />
                {detail.distance_km} km away
              </span>
            )}
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>
          {detail.description}
        </p>

        <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={14} />
            <span>{detail.address}{detail.city ? `, ${detail.city}` : ''}</span>
          </div>
          {detail.opening_hours && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} />
              <span>{detail.opening_hours}</span>
            </div>
          )}
        </div>

        {(detail.amenities || []).length > 0 && (
          <div className="tag-row">
            {detail.amenities.map((item) => (
              <span key={item} className="mini-tag">
                {item}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => onNavigate(detail)}>
            <Navigation size={15} /> Navigate on Map
          </button>
          <button className="btn" onClick={() => onToggleFavorite(detail.id)}>
            <Heart
              size={15}
              fill={detail.is_favorite ? '#e11d48' : 'none'}
              color={detail.is_favorite ? '#e11d48' : '#475569'}
            />
            {detail.is_favorite ? 'Favorited' : 'Add to Favorites'}
          </button>
        </div>

        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
          <h4 style={{ margin: '0 0 8px', fontSize: '0.88rem' }}>Explorer Reviews</h4>
          {reviews.length === 0 ? (
            <p style={{ fontSize: '0.79rem', color: '#64748b', margin: '0 0 10px' }}>
              No reviews yet. Be the first to share your experience.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    background: '#f8fafc',
                    borderRadius: 10,
                    padding: '8px 10px',
                    fontSize: '0.79rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>{rev.author_name}</span>
                    <span>{rev.rating}★</span>
                  </div>
                  <p style={{ margin: '4px 0 0', color: '#334155' }}>{rev.comment}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {error && <div className="alert-box">{typeof error === 'object' ? (error.message || JSON.stringify(error)) : error}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="input"
                style={{ width: 115 }}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 ★ Great</option>
                <option value={4}>4 ★ Good</option>
                <option value={3}>3 ★ Okay</option>
                <option value={2}>2 ★ Fair</option>
                <option value={1}>1 ★ Poor</option>
              </select>
              <input
                className="input"
                placeholder="Vibe tag (e.g. quiet, scenic)"
                value={vibeTag}
                onChange={(e) => setVibeTag(e.target.value)}
              />
            </div>
            <textarea
              className="input"
              rows={2}
              placeholder={user ? 'Share tips or atmosphere...' : 'Sign in to post a review...'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
            <button className="btn btn-sm" type="submit" disabled={submitting}>
              {user ? (submitting ? 'Posting...' : 'Post Review') : 'Sign In to Review'}
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
