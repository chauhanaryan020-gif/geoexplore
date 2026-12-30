export const CATEGORY_META = {
  all: { label: 'All Places', color: '#0f172a', badge: 'All' },
  hotel: { label: 'Hotels', color: '#0284c7', badge: 'Hotel' },
  hospital: { label: 'Hospitals', color: '#dc2626', badge: 'Hospital' },
  restaurant: { label: 'Restaurants', color: '#e11d48', badge: 'Food' },
  cafe: { label: 'Cafes', color: '#d97706', badge: 'Cafe' },
  park: { label: 'Parks & Lakes', color: '#16a34a', badge: 'Park' },
  workspace: { label: 'Workspaces', color: '#2563eb', badge: 'Work' },
  museum: { label: 'Museums', color: '#7c3aed', badge: 'Art' },
  landmark: { label: 'Landmarks', color: '#0891b2', badge: 'Sight' },
  nightlife: { label: 'Nightlife', color: '#9333ea', badge: 'Night' },
  shopping: { label: 'Bookstores & Shops', color: '#db2777', badge: 'Shop' },
};

export const VIBE_OPTIONS = [
  'quiet',
  'wifi',
  'scenic',
  'cozy',
  'outdoor',
  'romantic',
  'budget-friendly',
  'study',
  'sunset',
  'specialty-coffee',
];

export const AI_SAMPLE_PROMPTS = [
  'Quiet coffee shop with Wi-Fi for studying',
  'Scenic park or lake for a morning walk',
  'Romantic dinner spot or rooftop under 4 km',
  'Interactive museum or indie bookstore nearby',
];

export const DEFAULT_CENTER = {
  lat: 12.9716,
  lng: 77.5946,
  label: 'Bengaluru Central (Demo Hub)',
};

export function getCategoryColor(category) {
  return CATEGORY_META[category]?.color || '#334155';
}

export function formatPriceLevel(level) {
  const count = Math.max(1, Math.min(4, Number(level || 2)));
  return '$'.repeat(count);
}
