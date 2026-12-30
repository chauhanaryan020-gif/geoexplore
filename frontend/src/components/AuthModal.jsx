import { useState } from 'react';
import { X } from 'lucide-react';
import { loginUser, registerUser, updateUserPreferences } from '../api/client';
import { CATEGORY_META, VIBE_OPTIONS } from '../constants/categories';
import WalkerIcon from './WalkerIcon';

export default function AuthModal({
  user,
  walkingIcon = 'man',
  onWalkingIconChange,
  onClose,
  onAuthSuccess,
  onUserUpdated,
}) {
  const [mode, setMode] = useState(user ? 'preferences' : 'login');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [selectedCats, setSelectedCats] = useState(
    user?.preferred_categories || ['cafe', 'park', 'landmark']
  );
  const [selectedVibes, setSelectedVibes] = useState(
    user?.preferred_vibes || ['quiet', 'wifi', 'scenic']
  );
  const [selectedWalker, setSelectedWalker] = useState(user?.walking_icon || walkingIcon || 'man');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const categoryChoices = Object.keys(CATEGORY_META).filter((c) => c !== 'all');

  function toggleItem(list, setter, item) {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginUser({ email, password });
        onAuthSuccess(res);
      } else if (mode === 'register') {
        const res = await registerUser({
          name,
          email,
          password,
          preferred_categories: selectedCats,
          preferred_vibes: selectedVibes,
          walking_icon: selectedWalker,
        });
        onWalkingIconChange?.(res.user?.walking_icon || selectedWalker);
        onAuthSuccess(res);
      } else {
        const res = await updateUserPreferences({
          preferred_categories: selectedCats,
          preferred_vibes: selectedVibes,
          walking_icon: selectedWalker,
        });
        onWalkingIconChange?.(res.user?.walking_icon || selectedWalker);
        onUserUpdated(res.user);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Request failed. Please check backend & MySQL connection.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setMode('login');
    setEmail('demo@geoexplore.app');
    setPassword('demo1234');
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>
            {mode === 'login'
              ? 'Sign In to GeoExplore'
              : mode === 'register'
                ? 'Create Explorer Profile'
                : 'User Settings & Preferences'}
          </h3>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={15} />
          </button>
        </div>

        {!user && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}`}
              onClick={() => setMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : ''}`}
              onClick={() => setMode('register')}
            >
              Register
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={fillDemoCredentials}
              style={{ marginLeft: 'auto' }}
            >
              Use Demo Account
            </button>
          </div>
        )}

        {error && <div className="alert-box">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'register' && (
            <input
              className="input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          {mode !== 'preferences' && (
            <>
              <input
                className="input"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </>
          )}

          {(mode === 'register' || mode === 'preferences') && (
            <>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: 6 }}>
                  Walking Icon (Map & Navigation)
                </div>
                <div className="walker-picker">
                  {[
                    { id: 'man', label: 'Man Walking' },
                    { id: 'woman', label: 'Woman Walking' },
                  ].map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={`walker-option ${selectedWalker === option.id ? 'active' : ''}`}
                      onClick={() => setSelectedWalker(option.id)}
                    >
                      <WalkerIcon variant={option.id} size={20} />
                      <span>{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: 6 }}>
                  Preferred Categories
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {categoryChoices.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      className={`chip ${selectedCats.includes(cat) ? 'active' : ''}`}
                      onClick={() => toggleItem(selectedCats, setSelectedCats, cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: 6 }}>
                  Preferred Vibes & Amenities
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {VIBE_OPTIONS.map((vibe) => (
                    <button
                      type="button"
                      key={vibe}
                      className={`chip ${selectedVibes.includes(vibe) ? 'active' : ''}`}
                      onClick={() => toggleItem(selectedVibes, setSelectedVibes, vibe)}
                    >
                      {vibe}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading
              ? 'Saving...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
}
