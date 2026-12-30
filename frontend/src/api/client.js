import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('geoexplore_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function fetchNearbyPlaces(params) {
  const { data } = await api.get('/places/nearby', { params });
  return data;
}

export async function fetchPlaceDetail(id) {
  const { data } = await api.get(`/places/${id}`);
  return data;
}

export async function importOsmPlaces(payload) {
  const { data } = await api.post('/places/import-osm', payload);
  return data;
}

export async function reverseGeocode(lat, lng) {
  const { data } = await api.get('/places/reverse-geocode', { params: { lat, lng } });
  return data;
}

export async function fetchFallbackLocation() {
  const { data } = await api.get('/places/fallback-location');
  return data;
}

export async function createPlace(payload) {
  const { data } = await api.post('/places', payload);
  return data;
}

export async function addReview(placeId, payload) {
  const { data } = await api.post(`/places/${placeId}/reviews`, payload);
  return data;
}

export async function fetchRecommendations(params) {
  const { data } = await api.get('/recommendations', { params });
  return data;
}

export async function fetchAiSuggestions(payload) {
  const { data } = await api.post('/recommendations/ai-suggest', payload);
  return data;
}

export async function toggleFavorite(placeId) {
  const { data } = await api.post(`/favorites/${placeId}`);
  return data;
}

export async function removeFavorite(placeId) {
  const { data } = await api.delete(`/favorites/${placeId}`);
  return data;
}

export async function fetchFavorites(params) {
  const { data } = await api.get('/favorites', { params });
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateUserPreferences(payload) {
  const { data } = await api.put('/auth/preferences', payload);
  return data;
}

export default api;
