-- GeoExplore Seed Data
USE geoexplore;

-- Demo explorer account (password: demo1234)
INSERT INTO users (id, name, email, password_hash, preferred_categories, preferred_vibes, preferred_price_level, default_radius_km)
VALUES
  (1, 'Aarav Explorer', 'demo@geoexplore.app', '$2a$10$4ttfvtsGrgPZ.I4JXVugheXiPhdVU73pqsiKkgTQDKsWk/C6DOIOe', '["cafe", "park", "workspace", "landmark"]', '["quiet", "scenic", "wifi", "specialty-coffee"]', 2, 6.00)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO places (id, name, category, subcategory, description, address, city, latitude, longitude, rating, review_count, price_level, tags, amenities, opening_hours, best_time, image_url)
VALUES
  (1, 'Third Wave Coffee Indiranagar', 'cafe', 'Specialty Coffee',
   'Bright, minimalist artisan roastery with high-speed Wi-Fi, plenty of power outlets, and single-origin pour-overs ideal for remote work or relaxed catch-ups.',
   '100 Feet Road, Indiranagar', 'Bengaluru', 12.9784000, 77.6408000, 4.65, 342, 2,
   '["coffee", "wifi", "remote-work", "quiet", "pour-over", "pastries"]',
   '["Wi-Fi", "Power Outlets", "Air Conditioning", "Outdoor Seating"]',
   '07:30 - 23:00', 'morning', 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80'),

  (2, 'Cubbon Park', 'park', 'Urban Forest',
   'Historic 300-acre green lung in central Bengaluru featuring shaded bamboo groves, walking trails, heritage statues, and peaceful morning jogging loops.',
   'Kasturba Road, Sampangi Rama Nagar', 'Bengaluru', 12.9763000, 77.5929000, 4.82, 1890, 1,
   '["nature", "walking", "jogging", "scenic", "pet-friendly", "photography"]',
   '["Walking Trails", "Restrooms", "Shaded Benches", "Wheelchair Accessible"]',
   '06:00 - 18:00', 'morning', 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=900&q=80'),

  (3, 'Vidhana Soudha', 'landmark', 'Civic Heritage',
   'Monumental neo-Dravidian granite legislative building illuminated dramatically after sunset, surrounded by landscaped gardens.',
   'Dr Ambedkar Veedhi, Sampangi Rama Nagar', 'Bengaluru', 12.9797000, 77.5912000, 4.74, 1420, 1,
   '["architecture", "heritage", "photography", "evening-lights", "iconic"]',
   '["Photo Spot", "Nearby Metro", "Garden Promenade"]',
   'Open 24 Hours (Exterior)', 'evening', 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80'),

  (4, 'Matteo Coffea Church Street', 'cafe', 'Cozy Cafe',
   'Warm brick-walled hangout off MG Road serving espresso, cold brews, and desserts with energetic creative crowd and indoor seating.',
   'Church Street, Shanthala Nagar', 'Bengaluru', 12.9749000, 77.6039000, 4.45, 510, 2,
   '["coffee", "dessert", "cozy", "central", "hangout", "wifi"]',
   '["Wi-Fi", "Indoor Seating", "Air Conditioning"]',
   '08:30 - 23:30', 'afternoon', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80'),

  (5, 'Visvesvaraya Industrial & Technological Museum', 'museum', 'Science Museum',
   'Interactive science, aerospace, electronics, and robotics exhibits with hands-on galleries great for curious learners and families.',
   'Kasturba Road, Near Cubbon Park', 'Bengaluru', 12.9752000, 77.5964000, 4.68, 980, 1,
   '["science", "interactive", "family-friendly", "indoor", "educational"]',
   '["Ticket Counter", "Cafeteria", "Parking", "Wheelchair Accessible"]',
   '09:30 - 18:00', 'afternoon', 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=900&q=80'),

  (6, 'MTR (Mavalli Tiffin Rooms)', 'restaurant', 'South Indian Heritage',
   'Century-old culinary institution famous for crispy masala dosas, filter coffee, rava idli, and traditional thalis.',
   'Lalbagh Road, Mavalli', 'Bengaluru', 12.9552000, 77.5855000, 4.71, 2150, 2,
   '["south-indian", "breakfast", "heritage", "vegetarian", "filter-coffee", "local-favorite"]',
   '["Dine-In", "Family Seating", "Takeaway"]',
   '06:30 - 11:00, 12:30 - 21:00', 'morning', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=80'),

  (7, 'Lalbagh Botanical Garden', 'park', 'Botanical Garden',
   '240-acre historic botanical garden home to century-old trees, a Victorian glass house, serene lake views, and tropical flora.',
   'Mavalli, South Bengaluru', 'Bengaluru', 12.9507000, 77.5848000, 4.80, 2410, 1,
   '["nature", "lake", "botanical", "scenic", "walking", "quiet", "photography"]',
   '["Walking Paths", "Lake View", "Restrooms", "Parking"]',
   '06:00 - 19:00', 'morning', 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=900&q=80'),

  (8, 'WeWork Galaxy Residency Road', 'workspace', 'Coworking Hub',
   'Design-forward coworking space with quiet phone booths, ergonomic desks, high-speed fiber internet, and rooftop terrace.',
   'Residency Road, Ashok Nagar', 'Bengaluru', 12.9669000, 77.6003000, 4.58, 220, 3,
   '["coworking", "quiet", "wifi", "meeting-rooms", "focus", "ergonomic"]',
   '["Gigabit Wi-Fi", "Phone Booths", "Coffee Bar", "24/7 Access"]',
   '08:00 - 21:00', 'afternoon', 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80'),

  (9, 'Toit Brewpub', 'nightlife', 'Craft Brewery',
   'Lively neighborhood microbrewery in Indiranagar known for house craft beers, wood-fired pizzas, and buzzing evening atmosphere.',
   '100 Feet Road, Indiranagar', 'Bengaluru', 12.9791000, 77.6407000, 4.62, 1670, 3,
   '["craft-beer", "pizza", "lively", "social", "evening", "groups"]',
   '["Full Bar", "Outdoor Terrace", "Valet Parking"]',
   '12:00 - 01:00', 'night', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80'),

  (10, 'Ulsoor Lake Promenade', 'park', 'Lakeside Spot',
   'Scenic urban lake fringed with palm-lined islands and calm evening breezes, great for sunset strolls and unwinding.',
   'Ulsoor, Halasuru', 'Bengaluru', 12.9817000, 77.6199000, 4.38, 740, 1,
   '["lake", "sunset", "scenic", "walking", "breeze", "budget-friendly"]',
   '["Boating", "Lakeside Path", "Benches"]',
   '06:00 - 20:00', 'evening', 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80'),

  (11, 'National Gallery of Modern Art', 'museum', 'Art Gallery',
   'Colonial heritage mansion converted into a tranquil modern and contemporary Indian art museum with lush sculpture gardens and courtyard cafe.',
   'Palace Road, Vasanth Nagar', 'Bengaluru', 12.9896000, 77.5882000, 4.72, 690, 1,
   '["art", "quiet", "scenic", "cultural", "architecture", "cafe"]',
   '["Garden Cafe", "Parking", "Guided Tours", "Air Conditioning"]',
   '10:00 - 18:00', 'afternoon', 'https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=900&q=80'),

  (12, 'Araku Coffee Indiranagar', 'cafe', 'Flagship Roastery',
   'Architectural multi-level coffee experience featuring single-estate Araku beans, sensory tasting bar, and curated artisanal brunch.',
   '12th Main Road, HAL 2nd Stage, Indiranagar', 'Bengaluru', 12.9718000, 77.6448000, 4.66, 415, 3,
   '["specialty-coffee", "brunch", "design", "aesthetic", "quiet", "wifi"]',
   '["Wi-Fi", "Outdoor Courtyard", "Tasting Bar", "Valet"]',
   '08:00 - 23:00', 'morning', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80'),

  (13, 'Bangalore Palace', 'landmark', 'Royal Heritage',
   'Tudor-style 19th-century palace with fortified towers, carved wood interiors, vine-covered walls, and audio heritage tours.',
   'Vasanth Nagar, Palace Road', 'Bengaluru', 12.9988000, 77.5921000, 4.46, 1520, 2,
   '["palace", "history", "architecture", "photography", "heritage"]',
   '["Audio Guide", "Parking", "Souvenir Shop"]',
   '10:00 - 17:30', 'afternoon', 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=900&q=80'),

  (14, 'Rim Naam – Oberoi Courtyard', 'restaurant', 'Fine Dining',
   'Serene open-air Thai pavilion set amidst lily ponds and tropical gardens, offering a romantic candlelit ambiance.',
   'MG Road, Trinity Circle', 'Bengaluru', 12.9736000, 77.6184000, 4.78, 480, 4,
   '["romantic", "thai", "scenic", "quiet", "date-night", "garden"]',
   '["Outdoor Pavilion", "Valet Parking", "Vegetarian Options", "Full Bar"]',
   '12:30 - 15:00, 19:00 - 23:30', 'evening', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'),

  (15, 'Blossoms Book House', 'shopping', 'Independent Bookstore',
   'Beloved multi-floor independent bookstore packed with rare, used, and new titles across fiction, tech, philosophy, and art.',
   'Church Street, Shanthala Nagar', 'Bengaluru', 12.9756000, 77.6048000, 4.84, 1340, 1,
   '["books", "quiet", "culture", "indie", "budget-friendly", "central"]',
   '["Air Conditioning", "Curated Sections", "Card Payment"]',
   '10:30 - 21:00', 'afternoon', 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80'),

  (16, 'Champaca Bookstore & Cafe', 'cafe', 'Bookstore Cafe',
   'Tucked-away treehouse-like bookstore and cafe in a quiet lane, ideal for slow reading, journaling, and peaceful solo lunches.',
   'Edward Road, Vasanth Nagar', 'Bengaluru', 12.9873000, 77.5952000, 4.76, 390, 2,
   '["quiet", "books", "coffee", "treehouse", "solo-friendly", "study"]',
   '["Outdoor Deck", "Wi-Fi", "All-Day Breakfast"]',
   '10:00 - 19:30', 'afternoon', 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=900&q=80'),

  (17, 'Dyu Art Cafe', 'cafe', 'Art Courtyard Cafe',
   'Kerala-style courtyard home turned art gallery and cafe in Koramangala with lush plants, warm lighting, and signature chocolate cake.',
   '8th Block, Koramangala', 'Bengaluru', 12.9396000, 77.6197000, 4.57, 890, 2,
   '["art", "courtyard", "coffee", "cozy", "aesthetic", "dessert"]',
   '["Courtyard Seating", "Wi-Fi", "Art Exhibits"]',
   '10:00 - 22:30', 'evening', 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=900&q=80'),

  (18, 'Dialogues Cafe Koramangala', 'workspace', 'Pay-Per-Hour Space',
   'Community-focused coworking cafe where you pay for time rather than orders, with cozy reading nooks, board games, and reliable internet.',
   '4th Block, Koramangala', 'Bengaluru', 12.9347000, 77.6249000, 4.52, 310, 2,
   '["study", "coworking", "wifi", "quiet", "power-outlets", "budget-friendly"]',
   '["Unlimited Coffee", "High-Speed Wi-Fi", "Meeting Rooms", "Power Outlets"]',
   '09:00 - 22:00', 'afternoon', 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80'),

  (19, 'Bobs Bar Indiranagar', 'nightlife', 'Neighborhood Pub',
   'Laid-back open courtyard bar offering affordable comfort bites, nostalgic music, and relaxed evening vibes.',
   '100 Feet Road, Indiranagar', 'Bengaluru', 12.9765000, 77.6409000, 4.49, 1120, 2,
   '["casual", "budget-friendly", "outdoor", "nightlife", "social"]',
   '["Outdoor Courtyard", "Full Bar", "Late Night"]',
   '11:30 - 00:30', 'night', 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=900&q=80'),

  (20, 'UB City Skydeck & Piazza', 'shopping', 'Luxury Piazza',
   'Upscale open-air luxury plaza with fine dining terraces, skyline views, art installations, and designer boutiques.',
   'Vittal Mallya Road, Ashok Nagar', 'Bengaluru', 12.9716000, 77.5961000, 4.55, 1180, 4,
   '["luxury", "skyline", "dining", "evening", "architecture", "shopping"]',
   '["Valet Parking", "Open Piazza", "Fine Dining", "Elevator Access"]',
   '10:30 - 23:00', 'evening', 'https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&w=900&q=80'),

  (21, 'Sankey Tank Lake Park', 'park', 'Scenic Lake',
   'Tranquil man-made lake in Malleshwaram with paved lakeside walkways, birdwatching spots, and golden sunset reflections.',
   'Sadashivanagar, Malleshwaram', 'Bengaluru', 13.0095000, 77.5738000, 4.64, 870, 1,
   '["lake", "sunset", "jogging", "quiet", "scenic", "birdwatching"]',
   '["Walking Track", "Benches", "Boating"]',
   '06:00 - 20:00', 'evening', 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=900&q=80'),

  (22, 'CTR (Shri Sagar) Malleshwaram', 'restaurant', 'Iconic Breakfast Spot',
   'Legendary neighborhood eatery celebrated for golden benne masala dosa cooked with generous butter and crisp texture.',
   '7th Cross Road, Malleshwaram', 'Bengaluru', 12.9983000, 77.5697000, 4.79, 1940, 1,
   '["dosa", "breakfast", "budget-friendly", "iconic", "local-favorite", "vegetarian"]',
   '["Quick Service", "Takeaway", "Street Parking"]',
   '07:30 - 12:30, 16:00 - 21:00', 'morning', 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80'),

  (23, '13th Floor Rooftop Lounge', 'nightlife', 'Rooftop Viewpoint',
   'Panoramic city-skyline rooftop bar overlooking MG Road and Cubbon Park lights, tailored for sunset cocktails and skyline views.',
   'Barton Centre, MG Road', 'Bengaluru', 12.9752000, 77.6067000, 4.44, 650, 3,
   '["rooftop", "skyline", "sunset", "romantic", "cocktails", "scenic"]',
   '["Rooftop Terrace", "Full Bar", "City View", "Valet"]',
   '16:00 - 00:30', 'evening', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80'),

  (24, 'Indian Music Experience Museum', 'museum', 'Interactive Music Museum',
   'India’s only interactive music museum featuring sound gardens, instrument galleries, and multimedia storytelling.',
   'JP Nagar 7th Phase', 'Bengaluru', 12.8913000, 77.5844000, 4.77, 540, 2,
   '["music", "interactive", "cultural", "family-friendly", "unique", "indoor"]',
   '["Sound Garden", "Cafe", "Parking", "Wheelchair Accessible"]',
   '10:00 - 18:00', 'afternoon', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80'),

  (25, 'The Oberoi Bengaluru', 'hotel', 'Luxury Garden Hotel',
   'Award-winning five-star hotel set around century-old rain trees and manicured gardens on MG Road with quiet suites and fine dining.',
   '37-39 MG Road, Craig Park Layout', 'Bengaluru', 12.9735000, 77.6186000, 4.81, 1450, 4,
   '["hotel", "luxury", "garden", "wi-fi", "central", "quiet"]',
   '["Wi-Fi", "Pool", "Spa", "Valet Parking", "24/7 Concierge"]',
   'Open 24 Hours', 'any', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80'),

  (26, 'Bloom Hotel Church Street', 'hotel', 'Boutique Business Hotel',
   'Bright, budget-friendly boutique stay steps from MG Road Metro and Cubbon Park, popular with solo travelers and remote workers.',
   'Church Street, Shanthala Nagar', 'Bengaluru', 12.9754000, 77.6022000, 4.46, 780, 2,
   '["hotel", "budget-friendly", "wifi", "central", "solo-friendly"]',
   '["Wi-Fi", "24/7 Front Desk", "Air Conditioning", "Cafe"]',
   'Open 24 Hours', 'any', 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80'),

  (27, 'St. Martha’s Hospital', 'hospital', 'Multi-Specialty Hospital',
   'Historic multi-specialty hospital next to Cubbon Park providing 24/7 emergency care, diagnostics, and outpatient clinics.',
   'Nrupathunga Road, Sampangi Rama Nagar', 'Bengaluru', 12.9688000, 77.5877000, 4.35, 620, 2,
   '["hospital", "emergency", "24x7", "healthcare", "central"]',
   '["24/7 Emergency", "Pharmacy", "Wheelchair Accessible", "Parking"]',
   'Open 24 Hours', 'any', 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=900&q=80'),

  (28, 'Manipal Hospital HAL Old Airport Road', 'hospital', 'Tertiary Care Hospital',
   'Major multi-specialty medical center in Indiranagar/HAL offering 24/7 trauma care, cardiology, and specialist consultations.',
   '98 HAL Old Airport Road', 'Bengaluru', 12.9589000, 77.6489000, 4.48, 1290, 3,
   '["hospital", "emergency", "diagnostics", "24x7", "healthcare"]',
   '["24/7 Emergency", "ICU", "Pharmacy", "Wheelchair Accessible"]',
   'Open 24 Hours', 'any', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80')
ON DUPLICATE KEY UPDATE
  rating = VALUES(rating),
  description = VALUES(description),
  tags = VALUES(tags),
  amenities = VALUES(amenities);

INSERT INTO reviews (id, place_id, user_id, rating, comment, vibe_tag)
VALUES
  (1, 1, 1, 5, 'Super reliable Wi-Fi and great pour-over coffee for getting deep work done in the morning.', 'productive'),
  (2, 2, 1, 5, 'Nothing beats a 7 AM walk under the bamboo canopy before the city wakes up.', 'peaceful'),
  (3, 16, 1, 5, 'Feels like sitting inside a leafy treehouse with thoughtfully curated books.', 'cozy'),
  (4, 15, 1, 5, 'Spent two hours discovering rare second-hand architecture and sci-fi books.', 'inspiring')
ON DUPLICATE KEY UPDATE comment = VALUES(comment);

INSERT INTO user_favorites (id, user_id, place_id)
VALUES
  (1, 1, 1),
  (2, 1, 2),
  (3, 1, 16)
ON DUPLICATE KEY UPDATE created_at = created_at;
