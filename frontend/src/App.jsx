import { useCallback, useEffect, useMemo,useRef, useState } from 'react';
import axios from 'axios';
import {
  Compass,
  Heart,
  LocateFixed,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import {
  fetchAiSuggestions,
  fetchCurrentUser,
  fetchFallbackLocation,
  fetchFavorites,
  fetchHealth,
  fetchNearbyPlaces,
  fetchRecommendations,
  importOsmPlaces,
  reverseGeocode,
  toggleFavorite,
  updateUserPreferences,
} from './api/client';
import AddPlaceModal from './components/AddPlaceModal';
import AuthModal from './components/AuthModal';
import InteractiveMap from './components/InteractiveMap';
import LocationAlertModal from './components/LocationAlertModal';
import PlaceCard from './components/PlaceCard';
import PlaceDetailDrawer from './components/PlaceDetailDrawer';
import WalkerIcon from './components/WalkerIcon';
import { AI_SAMPLE_PROMPTS, CATEGORY_META, DEFAULT_CENTER } from './constants/categories';

export default function App() {
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [radiusKm, setRadiusKm] = useState(8);
  const [activeTab, setActiveTab] = useState('nearby');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('distance');

  const [places, setPlaces] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recTimeOfDay, setRecTimeOfDay] = useState('');
  const [aiQuery, setAiQuery] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [favCategory, setFavCategory] = useState('all');
  const [favSearchQuery, setFavSearchQuery] = useState('');
  const [favSortBy, setFavSortBy] = useState('recent');
  const [loadingFavorites, setLoadingFavorites] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);

  const [user, setUser] = useState(null);
  const [walkingIcon, setWalkingIcon] = useState(
    () => localStorage.getItem('geoexplore_walking_icon') || 'man'
  );
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddPlaceModal, setShowAddPlaceModal] = useState(false);

  const [serviceStatus, setServiceStatus] = useState({ mysql: 'checking', python_ai: 'checking' });
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [syncingOsm, setSyncingOsm] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('Using Demo Hub (Bengaluru)');
  const [errorMsg, setErrorMsg] = useState('');
  const [locationAlert, setLocationAlert] = useState(null);
  const [fallbackBusy, setFallbackBusy] = useState(false);
  const hasLoadedNearbyRef = useRef(false);

  // Check backend/MySQL/Python AI health on mount + restore auth token
  useEffect(() => {
    fetchHealth()
      .then((res) => {
        if (res?.services) setServiceStatus(res.services);
      })
      .catch(() => {
        setServiceStatus({ mysql: 'down', python_ai: 'down' });
      });

    const token = localStorage.getItem('geoexplore_token');
    if (token) {
      fetchCurrentUser()
        .then((res) => {
          setUser(res.user);
          if (res.user?.default_radius_km) {
            setRadiusKm(Number(res.user.default_radius_km));
          }
          if (res.user?.walking_icon) {
            setWalkingIcon(res.user.walking_icon);
            localStorage.setItem('geoexplore_walking_icon', res.user.walking_icon);
          }
        })
        .catch(() => {
          localStorage.removeItem('geoexplore_token');
        });
    }
  }, []);

  const loadNearby = useCallback(async () => {
    setLoadingNearby(true);
    setErrorMsg('');
    try {
      const data = await fetchNearbyPlaces({
        lat: center.lat,
        lng: center.lng,
        radius: radiusKm,
        category: selectedCategory,
        q: searchQuery || undefined,
        sort: sortBy,
      });
      setPlaces(data.places || []);
      hasLoadedNearbyRef.current = true;
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Could not reach backend/MySQL API.');
    } finally {
      setLoadingNearby(false);
    }
  }, [center.lat, center.lng, radiusKm, selectedCategory, searchQuery, sortBy]);

  const loadRecommendations = useCallback(async () => {
    setLoadingRecs(true);
    setErrorMsg('');
    try {
      const data = await fetchRecommendations({
        lat: center.lat,
        lng: center.lng,
        radius: radiusKm,
        limit: 8,
      });
      setRecommendations(data.recommendations || []);
      setRecTimeOfDay(data.time_of_day || '');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error || 'Python AI recommender service is offline (port 8000).'
      );
    } finally {
      setLoadingRecs(false);
    }
  }, [center.lat, center.lng, radiusKm]);

  const loadSavedFavorites = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      return;
    }
    setLoadingFavorites(true);
    try {
      const data = await fetchFavorites({ lat: center.lat, lng: center.lng });
      setFavorites(data.favorites || []);
    } catch {
      setFavorites([]);
    } finally {
      setLoadingFavorites(false);
    }
  }, [user, center.lat, center.lng]);

  useEffect(() => {
    loadNearby();
  }, [loadNearby]);

  useEffect(() => {
    loadSavedFavorites();
  }, [loadSavedFavorites]);

  useEffect(() => {
    if (activeTab === 'for-you') {
      loadRecommendations();
    }
  }, [activeTab, loadRecommendations]);

  async function handleAiSearch(customPrompt) {
    const q = (customPrompt ?? aiQuery).trim();
    if (q.length < 2) return;
    if (customPrompt) setAiQuery(customPrompt);
    setActiveTab('ai');
    setLoadingAi(true);
    setErrorMsg('');
    try {
      const data = await fetchAiSuggestions({
        query: q,
        lat: center.lat,
        lng: center.lng,
        radius: radiusKm,
        limit: 6,
      });
      setAiResult(data);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error || 'Python AI suggestion service is offline (port 8000).'
      );
    } finally {
      setLoadingAi(false);
    }
  }

  async function updateCenterWithGeocode(lat, lng, fallbackLabel, statusText) {
    const cleanLat = Number(Number(lat).toFixed(6));
    const cleanLng = Number(Number(lng).toFixed(6));
    setCenter({ lat: cleanLat, lng: cleanLng, label: fallbackLabel });
    setRouteInfo(null);
    setSelectedPlace(null);
    setGpsStatus(statusText);

    try {
      const geo = await reverseGeocode(cleanLat, cleanLng);
      if (geo?.label) {
        setCenter((prev) =>
          prev.lat === cleanLat && prev.lng === cleanLng
            ? { ...prev, label: geo.label }
            : prev
        );
      }
    } catch {
      // Keep fallback label if reverse geocoding is unavailable
    }
  }

  function buildGpsAlert(err, attemptedFallback) {
    const codeMap = {
      1: {
        code: 'PERMISSION_DENIED',
        title: 'Location Permission Denied',
        message:
          'Your browser blocked location access, so GeoExplore cannot read your live GPS coordinates.',
        hint: 'Click the lock/site-settings icon next to the browser address bar, set Location to "Allow", and click Retry Live GPS.',
      },
      2: {
        code: 'POSITION_UNAVAILABLE',
        title: 'GPS / Location Signal Unavailable',
        message:
          'Your device could not determine its current position. Device GPS or OS location services may be turned off.',
        hint: 'Turn on Location / GPS in your device settings (Windows Settings -> Privacy & Security -> Location, or Android Quick Settings), then retry.',
      },
      3: {
        code: 'TIMEOUT',
        title: 'GPS Request Timed Out',
        message:
          'High-accuracy and network location requests both timed out before receiving a fix.',
        hint: 'Move near a window or enable Wi-Fi/GPS for faster positioning, or choose an approximate/map fallback below.',
      },
    };

    const mapped = codeMap[err?.code] || {
      code: 'LOCATION_ERROR',
      title: 'Could Not Detect Location',
      message: err?.message || 'An unexpected geolocation error occurred.',
      hint: 'Allow location permission and ensure GPS/Wi-Fi location is active, or use a fallback location.',
    };

    return {
      ...mapped,
      debugInfo: `origin=${window.location.origin} | secureContext=${window.isSecureContext} | fallbackAttempted=${attemptedFallback} | rawError=${err?.message || 'n/a'}`,
    };
  }

  async function handleUseMyGps() {
    if (!window.isSecureContext) {
      console.warn('[GeoExplore GPS] Blocked: non-secure context', window.location.origin);
      setGpsStatus('HTTPS required for live GPS — using fallback');
      setLocationAlert({
        code: 'INSECURE_CONTEXT',
        title: 'HTTPS Required for Browser GPS',
        message:
          'Browsers block navigator.geolocation on non-HTTPS URLs (except localhost). Open this app over HTTPS or localhost to use live GPS.',
        hint: 'Open http://localhost:5173 or serve the site over HTTPS, or pick a fallback location below.',
        debugInfo: `origin=${window.location.origin} | isSecureContext=false`,
      });
      return;
    }

    if (!navigator.geolocation) {
      console.warn('[GeoExplore GPS] navigator.geolocation unavailable');
      setGpsStatus('Geolocation not supported in this browser');
      setLocationAlert({
        code: 'UNSUPPORTED',
        title: 'Geolocation Not Supported',
        message: 'This browser does not support the Geolocation API.',
        hint: 'Use a modern browser (Chrome, Edge, Firefox, Safari) or choose a fallback location below.',
        debugInfo: `userAgent=${navigator.userAgent}`,
      });
      return;
    }

    let permissionState = 'unknown';
    try {
      if (navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        permissionState = status.state;
        console.info('[GeoExplore GPS] Permission state:', permissionState);
      }
    } catch {
      // Permissions API not supported in all browsers
    }

    setLocationAlert(null);
    setGpsStatus('Acquiring high-accuracy GPS...');

    const requestPosition = (options) =>
      new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });

    try {
      const pos = await requestPosition({
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      });
      const acc = Math.round(pos.coords.accuracy || 0);
      console.info('[GeoExplore GPS] High-accuracy lock:', pos.coords.latitude, pos.coords.longitude, `±${acc}m`);
      await updateCenterWithGeocode(
        pos.coords.latitude,
        pos.coords.longitude,
        'Live GPS Position',
        `Live GPS locked (±${acc} m)`
      );
    } catch (highErr) {
      console.warn('[GeoExplore GPS] High-accuracy attempt failed:', highErr.code, highErr.message);

      if (highErr?.code === 1 || permissionState === 'denied') {
        setGpsStatus('GPS permission denied');
        setLocationAlert(buildGpsAlert(highErr, false));
        return;
      }

      // Retry once with network/Wi-Fi accuracy when GPS hardware times out or is unavailable
      setGpsStatus('Retrying with network location...');
      try {
        const pos = await requestPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        });
        const acc = Math.round(pos.coords.accuracy || 0);
        console.info('[GeoExplore GPS] Standard-accuracy lock:', pos.coords.latitude, pos.coords.longitude, `±${acc}m`);
        await updateCenterWithGeocode(
          pos.coords.latitude,
          pos.coords.longitude,
          'Live Location (Network)',
          `Location locked (±${acc} m)`
        );
      } catch (lowErr) {
        console.warn('[GeoExplore GPS] Network fallback failed:', lowErr.code, lowErr.message);
        setGpsStatus(
          lowErr?.code === 2
            ? 'GPS unavailable — turn on device Location'
            : 'GPS timed out — choose fallback location'
        );
        setLocationAlert(buildGpsAlert(lowErr, true));
      }
    }
  }

  async function handleUseApproximateLocation() {
    setFallbackBusy(true);
    try {
      const fb = await fetchFallbackLocation();
      setLocationAlert(null);
      await updateCenterWithGeocode(
        fb.lat,
        fb.lng,
        fb.label || 'Approximate Location',
        fb.source === 'ip-geolocation'
          ? `Approximate network location (${fb.label})`
          : 'Using Demo Hub (Bengaluru)'
      );
    } catch {
      handleResetDemoHub();
      setLocationAlert(null);
    } finally {
      setFallbackBusy(false);
    }
  }

  function handleMapClick(lat, lng) {
    updateCenterWithGeocode(lat, lng, 'Custom Map Pin', 'Custom pin selected');
  }

  function handleResetDemoHub() {
    setCenter(DEFAULT_CENTER);
    setRouteInfo(null);
    setSelectedPlace(null);
    setLocationAlert(null);
    setGpsStatus('Using Demo Hub (Bengaluru)');
  }

  async function handleSyncOsmPlaces() {
    setSyncingOsm(true);
    setErrorMsg('');
    try {
      const res = await importOsmPlaces({
        lat: center.lat,
        lng: center.lng,
        radius_km: Math.min(5, radiusKm),
      });
      setGpsStatus(res.message);
      await loadNearby();
      if (activeTab === 'for-you') await loadRecommendations();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to sync OpenStreetMap places.');
    } finally {
      setSyncingOsm(false);
    }
  }
const syncedLocationsRef = useRef(new Set());

  useEffect(() => {
    if (
      hasLoadedNearbyRef.current &&
      !loadingNearby &&
      !syncingOsm &&
      places.length === 0 &&
      selectedCategory === 'all' &&
      !searchQuery.trim() &&
      center?.lat &&
      center?.lng
    ) {
      const locKey = `${center.lat.toFixed(2)},${center.lng.toFixed(2)}`;
      if (!syncedLocationsRef.current.has(locKey)) {
        syncedLocationsRef.current.add(locKey);
        handleSyncOsmPlaces();
      }
    }
  }, [loadingNearby, syncingOsm, places.length, selectedCategory, searchQuery, center?.lat, center?.lng]);
  async function handleNavigatePlace(place) {
    setSelectedPlace(place);
    try {
      const url = `https://router.project-osrm.org/route/v1/foot/${center.lng},${center.lat};${place.longitude},${place.latitude}?overview=full&geometries=geojson&steps=true`;
      const { data } = await axios.get(url, { timeout: 6000 });
      const route = data?.routes?.[0];
      if (route) {
        const distKm = route.distance / 1000;
        const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const steps = (route.legs?.[0]?.steps || [])
          .slice(0, 8)
          .map((s) => `${s.maneuver?.modifier ? `${s.maneuver.type} ${s.maneuver.modifier}` : s.maneuver?.type || 'Walk'} ${s.name ? `onto ${s.name}` : ''} (${Math.round(s.distance)} m)`);
        setRouteInfo({
          destination: place,
          distanceKm: distKm.toFixed(2),
          durationMin: Math.max(1, Math.round(distKm * 12.5)),
          mode: 'OSRM Walking Route',
          coordinates: coords,
          steps,
        });
        return;
      }
    } catch {
      // Fallback to direct geodesic walking preview
    }

    const fallbackDist = Number(place.distance_km ?? 1.5);
    setRouteInfo({
      destination: place,
      distanceKm: fallbackDist.toFixed(2),
      durationMin: Math.max(2, Math.round(fallbackDist * 12.5)),
      mode: 'Direct Walking Preview',
      coordinates: [
        [center.lat, center.lng],
        [place.latitude, place.longitude],
      ],
      steps: [`Walk toward ${place.name} (${place.address})`],
    });
  }

  async function handleToggleFavorite(placeId) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    try {
      const res = await toggleFavorite(placeId);
      const updateFav = (item) =>
        item.id === placeId ? { ...item, is_favorite: res.is_favorite } : item;

      setPlaces((prev) => prev.map(updateFav));
      setRecommendations((prev) =>
        prev.map((rec) => ({ ...rec, place: updateFav(rec.place) }))
      );
      if (aiResult) {
        setAiResult((prev) => ({
          ...prev,
          suggestions: prev.suggestions.map((s) => ({ ...s, place: updateFav(s.place) })),
        }));
      }
      if (selectedPlace?.id === placeId) {
        setSelectedPlace((prev) => (prev ? { ...prev, is_favorite: res.is_favorite } : null));
      }
      await loadSavedFavorites();
    } catch {
      setErrorMsg('Could not update favorite place.');
    }
  }

  function handleWalkingIconSelect(variant) {
    const next = variant === 'woman' ? 'woman' : 'man';
    setWalkingIcon(next);
    localStorage.setItem('geoexplore_walking_icon', next);
    if (user) {
      updateUserPreferences({ walking_icon: next })
        .then((res) => {
          if (res?.user) setUser(res.user);
        })
        .catch(() => {});
    }
  }

  function handleAuthSuccess({ token, user: authUser }) {
    localStorage.setItem('geoexplore_token', token);
    setUser(authUser);
    if (authUser?.walking_icon) {
      setWalkingIcon(authUser.walking_icon);
      localStorage.setItem('geoexplore_walking_icon', authUser.walking_icon);
    }
    loadNearby();
  }

  function handleLogout() {
    localStorage.removeItem('geoexplore_token');
    setUser(null);
    setFavorites([]);
    loadNearby();
  }

  const filteredFavorites = useMemo(() => {
    const q = favSearchQuery.trim().toLowerCase();
    const list = favorites.filter((place) => {
      if (favCategory !== 'all' && place.category !== favCategory) return false;
      if (!q) return true;
      return (
        place.name?.toLowerCase().includes(q) ||
        place.description?.toLowerCase().includes(q) ||
        place.address?.toLowerCase().includes(q) ||
        place.category?.toLowerCase().includes(q)
      );
    });
    if (favSortBy === 'distance') {
      return [...list].sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));
    }
    if (favSortBy === 'rating') {
      return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return list;
  }, [favorites, favCategory, favSearchQuery, favSortBy]);

  const mapPlaces = useMemo(() => {
    if (activeTab === 'for-you' && recommendations.length > 0) {
      return recommendations.map((r) => ({ ...r.place, distance_km: r.distance_km }));
    }
    if (activeTab === 'ai' && aiResult?.suggestions?.length > 0) {
      return aiResult.suggestions.map((s) => ({ ...s.place, distance_km: s.distance_km }));
    }
    if (activeTab === 'favorites') {
      return filteredFavorites;
    }
    return places;
  }, [activeTab, places, recommendations, aiResult, filteredFavorites]);

  const highlightedIds = useMemo(() => {
    if (activeTab === 'for-you') return recommendations.slice(0, 3).map((r) => r.place.id);
    if (activeTab === 'ai' && aiResult) return aiResult.suggestions.slice(0, 3).map((s) => s.place.id);
    return [];
  }, [activeTab, recommendations, aiResult]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Compass size={20} />
          </div>
          <div>
            <div className="brand-title">GeoExplore</div>
            <div className="brand-subtitle">Location-Based Smart Discovery Platform</div>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="status-pills" title="Backend microservice connectivity">
            <span className="status-dot-pill">
              <span className={`dot ${serviceStatus.mysql}`} />
              MySQL
            </span>
            <span className="status-dot-pill">
              <span className={`dot ${serviceStatus.python_ai}`} />
              Python AI
            </span>
          </div>

          <div className="walker-toggle-pill" title="User Settings: Select Man or Woman walking icon">
            <button
              type="button"
              className={`walker-toggle-btn ${walkingIcon === 'man' ? 'active' : ''}`}
              onClick={() => handleWalkingIconSelect('man')}
              aria-label="Select Man walking icon"
            >
              <WalkerIcon variant="man" size={14} /> Man
            </button>
            <button
              type="button"
              className={`walker-toggle-btn ${walkingIcon === 'woman' ? 'active' : ''}`}
              onClick={() => handleWalkingIconSelect('woman')}
              aria-label="Select Woman walking icon"
            >
              <WalkerIcon variant="woman" size={14} /> Woman
            </button>
          </div>

          <button
            className="btn btn-sm"
            onClick={() => (user ? setShowAddPlaceModal(true) : setShowAuthModal(true))}
          >
            <Plus size={14} /> Add Place
          </button>

          {user ? (
            <>
              <button className="btn btn-sm" onClick={() => setShowAuthModal(true)}>
                <SlidersHorizontal size={14} /> {user.name}
              </button>
              <button className="btn btn-sm" onClick={handleLogout} title="Sign out">
                <LogOut size={14} />
              </button>
            </>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => setShowAuthModal(true)}>
              <User size={14} /> Sign In
            </button>
          )}
        </div>
      </header>

      <main className="workspace">
        <section className="sidebar">
          <div className="gps-banner">
            <div className="gps-coords">
              <strong>
                <MapPin size={13} style={{ verticalAlign: 'text-bottom' }} /> {center.label}
              </strong>
              <span>
                {center.lat.toFixed(4)}, {center.lng.toFixed(4)} · {gpsStatus}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button className="btn btn-primary btn-sm" onClick={handleUseMyGps}>
                <LocateFixed size={13} /> GPS
              </button>
              <button
                className="btn btn-sm"
                onClick={handleSyncOsmPlaces}
                disabled={syncingOsm}
                title="Import real nearby places from OpenStreetMap into MySQL"
              >
                <RefreshCw size={13} /> {syncingOsm ? 'Syncing...' : 'OSM Sync'}
              </button>
            </div>
          </div>

          <nav className="tabs">
            <button
              className={`tab-btn ${activeTab === 'nearby' ? 'active' : ''}`}
              onClick={() => setActiveTab('nearby')}
            >
              <MapPin size={14} /> Nearby
            </button>
            <button
              className={`tab-btn ${activeTab === 'for-you' ? 'active' : ''}`}
              onClick={() => setActiveTab('for-you')}
            >
              <Compass size={14} /> For You
            </button>
            <button
              className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai')}
            >
              <Sparkles size={14} /> AI Discover
            </button>
            <button
              className={`tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
              onClick={() => setActiveTab('favorites')}
            >
              <Heart size={14} /> Favorites
              {user && favorites.length > 0 && (
                <span className="tab-badge">{favorites.length}</span>
              )}
            </button>
          </nav>

          {activeTab === 'nearby' && (
            <div className="panel-controls">
              <div className="search-row">
                <div className="input-wrap">
                  <Search size={15} className="input-icon" />
                  <input
                    className="input with-icon"
                    placeholder="Search cafes, lakes, museums..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="input"
                  style={{ width: 115 }}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="distance">Nearest</option>
                  <option value="rating">Top Rated</option>
                  <option value="popular">Popular</option>
                </select>
              </div>

              <div className="radius-row">
                <span>Radius: <strong>{radiusKm} km</strong></span>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="1"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                />
                <span>{places.length} found</span>
              </div>

              <div className="category-chips">
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <button
                    key={key}
                    className={`chip ${selectedCategory === key ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(key)}
                  >
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'for-you' && (
            <div className="panel-controls">
              <div className="radius-row">
                <span>
                  Personalized for <strong>{recTimeOfDay || 'now'}</strong> ({radiusKm} km)
                </span>
                <button className="btn btn-sm" onClick={loadRecommendations} disabled={loadingRecs}>
                  <RefreshCw size={13} /> Refresh
                </button>
              </div>
              <input
                type="range"
                min="1"
                max="25"
                step="1"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                style={{ accentColor: '#0d9488' }}
              />
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="panel-controls">
              <div className="ai-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem' }}>
                  <Sparkles size={15} color="#0d9488" />
                  <span>AI Place Discovery Assistant</span>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAiSearch();
                  }}
                  style={{ display: 'flex', gap: 7 }}
                >
                  <input
                    className="input"
                    placeholder="e.g. quiet cafe with wifi under 4 km..."
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                  />
                  <button className="btn btn-accent btn-sm" type="submit" disabled={loadingAi}>
                    {loadingAi ? 'Thinking...' : 'Ask AI'}
                  </button>
                </form>
                <div className="ai-prompts">
                  {AI_SAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="ai-prompt-chip"
                      onClick={() => handleAiSearch(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
                {aiResult && (
                  <div className="ai-summary">
                    <div>{aiResult.summary}</div>
                    <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      <span className="mini-tag">Engine: {aiResult.engine}</span>
                      {(aiResult.parsed_intent?.detected_categories || []).map((c) => (
                        <span key={c} className="mini-tag">Category: {c}</span>
                      ))}
                      {(aiResult.parsed_intent?.detected_vibes || []).map((v) => (
                        <span key={v} className="mini-tag">Vibe: {v}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'favorites' && user && (
            <div className="panel-controls">
              <div className="search-row">
                <div className="input-wrap">
                  <Search size={15} className="input-icon" />
                  <input
                    className="input with-icon"
                    placeholder="Search favorite places..."
                    value={favSearchQuery}
                    onChange={(e) => setFavSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="input"
                  style={{ width: 125 }}
                  value={favSortBy}
                  onChange={(e) => setFavSortBy(e.target.value)}
                >
                  <option value="recent">Recent</option>
                  <option value="distance">Nearest</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>

              <div className="category-chips">
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <button
                    key={key}
                    className={`chip ${favCategory === key ? 'active' : ''}`}
                    onClick={() => setFavCategory(key)}
                  >
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="cards-scroll">
            {errorMsg && <div className="alert-box">{errorMsg}</div>}

            {activeTab === 'nearby' && (
              <>
                {loadingNearby ? (
                  <div className="empty-state">Loading nearby places from MySQL...</div>
                ) : places.length === 0 ? (
                  <div className="empty-state">
                    <div>No places found within {radiusKm} km of this pin.</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleSyncOsmPlaces}>
                        Import Real OSM Places Here
                      </button>
                      <button className="btn btn-sm" onClick={handleResetDemoHub}>
                        Jump to Demo Hub (Bengaluru)
                      </button>
                    </div>
                  </div>
                ) : (
                  places.map((place) => (
                    <PlaceCard
                      key={place.id}
                      place={place}
                      isSelected={selectedPlace?.id === place.id}
                      onSelect={setSelectedPlace}
                      onNavigate={handleNavigatePlace}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))
                )}
              </>
            )}

            {activeTab === 'for-you' && (
              <>
                {loadingRecs ? (
                  <div className="empty-state">Running Python AI recommendation engine...</div>
                ) : recommendations.length === 0 ? (
                  <div className="empty-state">
                    No recommendations within {radiusKm} km. Try expanding the radius or syncing OSM places.
                  </div>
                ) : (
                  recommendations.map((rec) => (
                    <PlaceCard
                      key={rec.place.id}
                      place={rec.place}
                      distanceKm={rec.distance_km}
                      matchPercent={rec.match_percent}
                      aiNote={rec.ai_note}
                      isSelected={selectedPlace?.id === rec.place.id}
                      onSelect={setSelectedPlace}
                      onNavigate={handleNavigatePlace}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))
                )}
              </>
            )}

            {activeTab === 'ai' && (
              <>
                {loadingAi ? (
                  <div className="empty-state">Analyzing query intent & ranking local places...</div>
                ) : !aiResult ? (
                  <div className="empty-state">
                    Ask GeoExplore AI what vibe, activity, or budget you are looking for.
                  </div>
                ) : aiResult.suggestions.length === 0 ? (
                  <div className="empty-state">
                    No matches found in range. Try increasing the radius or clicking OSM Sync.
                  </div>
                ) : (
                  aiResult.suggestions.map((item) => (
                    <PlaceCard
                      key={item.place.id}
                      place={item.place}
                      distanceKm={item.distance_km}
                      matchPercent={item.match_percent}
                      aiNote={item.ai_note}
                      isSelected={selectedPlace?.id === item.place.id}
                      onSelect={setSelectedPlace}
                      onNavigate={handleNavigatePlace}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))
                )}
              </>
            )}

            {activeTab === 'favorites' && (
              <>
                {!user ? (
                  <div className="empty-state">
                    <div>Sign in to save favorite places and sync them across sessions.</div>
                    <button className="btn btn-primary btn-sm" onClick={() => setShowAuthModal(true)}>
                      Sign In / Register
                    </button>
                  </div>
                ) : loadingFavorites ? (
                  <div className="empty-state">Loading your favorite places...</div>
                ) : favorites.length === 0 ? (
                  <div className="empty-state">
                    You have not added any favorite places yet. Tap the heart icon on any place to save it here.
                  </div>
                ) : filteredFavorites.length === 0 ? (
                  <div className="empty-state">
                    No favorite places match your current filter.
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        setFavCategory('all');
                        setFavSearchQuery('');
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  filteredFavorites.map((place) => (
                    <PlaceCard
                      key={place.id}
                      place={place}
                      isSelected={selectedPlace?.id === place.id}
                      onSelect={setSelectedPlace}
                      onNavigate={handleNavigatePlace}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))
                )}
              </>
            )}
          </div>
        </section>

        <section style={{ position: 'relative', minHeight: 0 }}>
          <InteractiveMap
            center={center}
            radiusKm={radiusKm}
            places={mapPlaces}
            highlightedIds={highlightedIds}
            selectedPlace={selectedPlace}
            routeInfo={routeInfo}
            walkingIcon={walkingIcon}
            onSelectPlace={setSelectedPlace}
            onNavigatePlace={handleNavigatePlace}
            onToggleFavorite={handleToggleFavorite}
            onClearRoute={() => setRouteInfo(null)}
            onMapClick={handleMapClick}
          />

          <PlaceDetailDrawer
            place={selectedPlace}
            user={user}
            onClose={() => setSelectedPlace(null)}
            onNavigate={handleNavigatePlace}
            onToggleFavorite={handleToggleFavorite}
            onRequireAuth={() => setShowAuthModal(true)}
            onReviewPosted={(placeId, rating, reviewCount) => {
              setPlaces((prev) =>
                prev.map((p) =>
                  p.id === placeId ? { ...p, rating, review_count: reviewCount } : p
                )
              );
            }}
          />
        </section>
      </main>

      {showAuthModal && (
        <AuthModal
          user={user}
          walkingIcon={walkingIcon}
          onWalkingIconChange={handleWalkingIconSelect}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={handleAuthSuccess}
          onUserUpdated={(updatedUser) => {
            setUser(updatedUser);
            if (updatedUser?.walking_icon) {
              setWalkingIcon(updatedUser.walking_icon);
              localStorage.setItem('geoexplore_walking_icon', updatedUser.walking_icon);
            }
          }}
        />
      )}

      {showAddPlaceModal && (
        <AddPlaceModal
          center={center}
          onClose={() => setShowAddPlaceModal(false)}
          onPlaceCreated={(newPlace) => {
            setPlaces((prev) => [newPlace, ...prev]);
            setSelectedPlace(newPlace);
          }}
        />
      )}

      {locationAlert && (
        <LocationAlertModal
          alert={locationAlert}
          busy={fallbackBusy}
          onRetryGps={handleUseMyGps}
          onUseApproxLocation={handleUseApproximateLocation}
          onUseDemoHub={handleResetDemoHub}
          onClose={() => setLocationAlert(null)}
        />
      )}
    </div>
  );
}
