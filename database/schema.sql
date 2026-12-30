-- GeoExplore – Location-Based Smart Discovery Platform
-- MySQL 8.0+ Schema

CREATE DATABASE IF NOT EXISTS geoexplore
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE geoexplore;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  preferred_categories JSON NULL,
  preferred_vibes JSON NULL,
  preferred_price_level TINYINT DEFAULT 2,
  default_radius_km DECIMAL(5,2) DEFAULT 5.00,
  walking_icon ENUM('man', 'woman') NOT NULL DEFAULT 'man',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  external_osm_id VARCHAR(64) NULL UNIQUE,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(64) NOT NULL,
  subcategory VARCHAR(64) NULL,
  description TEXT NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT 'Bengaluru',
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  rating DECIMAL(3,2) NOT NULL DEFAULT 4.20,
  review_count INT NOT NULL DEFAULT 0,
  price_level TINYINT NOT NULL DEFAULT 2,
  tags JSON NULL,
  amenities JSON NULL,
  opening_hours VARCHAR(120) NULL,
  best_time ENUM('morning', 'afternoon', 'evening', 'night', 'any') NOT NULL DEFAULT 'any',
  image_url VARCHAR(512) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_places_category (category),
  INDEX idx_places_coords (latitude, longitude),
  INDEX idx_places_rating (rating),
  FULLTEXT INDEX idx_places_search (name, description, category, address)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  user_id INT NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT NOT NULL,
  vibe_tag VARCHAR(64) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),
  INDEX idx_reviews_place (place_id),
  INDEX idx_reviews_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  place_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_place (user_id, place_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS search_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  query_text VARCHAR(255) NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  radius_km DECIMAL(5,2) NOT NULL DEFAULT 5.00,
  selected_place_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_history_place FOREIGN KEY (selected_place_id) REFERENCES places(id) ON DELETE SET NULL,
  INDEX idx_history_user (user_id)
) ENGINE=InnoDB;
