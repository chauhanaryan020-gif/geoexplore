import { useState } from 'react';
import { X } from 'lucide-react';
import { createPlace } from '../api/client';
import { CATEGORY_META } from '../constants/categories';

export default function AddPlaceModal({ center, onClose, onPlaceCreated }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('cafe');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [tagsText, setTagsText] = useState('wifi, cozy');
  const [priceLevel, setPriceLevel] = useState(2);
  const [bestTime, setBestTime] = useState('any');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categories = Object.keys(CATEGORY_META).filter((c) => c !== 'all');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const res = await createPlace({
        name,
        category,
        description,
        address,
        city,
        latitude: center.lat,
        longitude: center.lng,
        price_level: Number(priceLevel),
        tags,
        best_time: bestTime,
      });
      onPlaceCreated(res.place);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add place.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Add Place at Current GPS Pin</h3>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={15} />
          </button>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#475569' }}>
          Coordinates: {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
        </div>

        {error && <div className="alert-box">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="input"
            placeholder="Place name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              className="input"
              value={priceLevel}
              onChange={(e) => setPriceLevel(Number(e.target.value))}
            >
              <option value={1}>$ Budget</option>
              <option value={2}>$$ Moderate</option>
              <option value={3}>$$$ Upscale</option>
              <option value={4}>$$$$ Luxury</option>
            </select>
          </div>
          <input
            className="input"
            placeholder="Street address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <select
              className="input"
              value={bestTime}
              onChange={(e) => setBestTime(e.target.value)}
            >
              <option value="any">Best Time: Any</option>
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
          </div>
          <input
            className="input"
            placeholder="Comma-separated tags (e.g. quiet, wifi, rooftop)"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
          <textarea
            className="input"
            rows={3}
            placeholder="Describe what makes this spot great..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Saving to MySQL...' : 'Save Place'}
          </button>
        </form>
      </div>
    </div>
  );
}
