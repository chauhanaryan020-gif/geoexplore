import json
import os
from typing import List, Optional
import pymysql
from dotenv import load_dotenv

from .schemas import PlaceItem, UserProfile

load_dotenv()


def _parse_json_list(raw) -> List[str]:
    if raw is None:
        return []
    if isinstance(raw, list):
        return [str(item) for item in raw]
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return [str(item) for item in parsed] if isinstance(parsed, list) else []
        except json.JSONDecodeError:
            return []
    return []


def get_mysql_connection():
    return pymysql.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.getenv("MYSQL_PASSWORD", ""),
        database=os.getenv("MYSQL_DATABASE", "geoexplore"),
        cursorclass=pymysql.cursors.DictCursor,
        connect_timeout=5,
    )


def fetch_places_from_mysql(latitude: float, longitude: float, radius_km: float) -> List[PlaceItem]:
    """Fetch places within a bounding-box / Haversine radius from MySQL."""
    sql = """
        SELECT
            id, name, category, subcategory, description, address, city,
            CAST(latitude AS DOUBLE) AS latitude,
            CAST(longitude AS DOUBLE) AS longitude,
            CAST(rating AS DOUBLE) AS rating,
            review_count, price_level, tags, amenities, opening_hours, best_time, image_url,
            (
                6371 * ACOS(
                    LEAST(1.0, GREATEST(-1.0,
                        COS(RADIANS(%s)) * COS(RADIANS(latitude)) *
                        COS(RADIANS(longitude) - RADIANS(%s)) +
                        SIN(RADIANS(%s)) * SIN(RADIANS(latitude))
                    ))
                )
            ) AS distance_km
        FROM places
        HAVING distance_km <= %s
        ORDER BY distance_km ASC
        LIMIT 250
    """
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, (latitude, longitude, latitude, radius_km))
            rows = cursor.fetchall()
            return [
                PlaceItem(
                    id=row["id"],
                    name=row["name"],
                    category=row["category"],
                    subcategory=row.get("subcategory"),
                    description=row.get("description") or "",
                    address=row.get("address") or "",
                    city=row.get("city") or "",
                    latitude=float(row["latitude"]),
                    longitude=float(row["longitude"]),
                    rating=float(row["rating"] or 4.0),
                    review_count=int(row["review_count"] or 0),
                    price_level=int(row["price_level"] or 2),
                    tags=_parse_json_list(row.get("tags")),
                    amenities=_parse_json_list(row.get("amenities")),
                    opening_hours=row.get("opening_hours"),
                    best_time=row.get("best_time") or "any",
                    image_url=row.get("image_url"),
                )
                for row in rows
            ]
    finally:
        conn.close()


def fetch_user_profile_from_mysql(user_id: Optional[int]) -> Optional[UserProfile]:
    if not user_id:
        return None
    conn = get_mysql_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                "SELECT id, preferred_categories, preferred_vibes, preferred_price_level FROM users WHERE id = %s",
                (user_id,),
            )
            user_row = cursor.fetchone()
            if not user_row:
                return None
            cursor.execute(
                "SELECT place_id FROM user_favorites WHERE user_id = %s",
                (user_id,),
            )
            fav_rows = cursor.fetchall()
            return UserProfile(
                user_id=user_id,
                preferred_categories=_parse_json_list(user_row.get("preferred_categories")),
                preferred_vibes=_parse_json_list(user_row.get("preferred_vibes")),
                preferred_price_level=user_row.get("preferred_price_level"),
                favorite_place_ids=[int(r["place_id"]) for r in fav_rows],
            )
    finally:
        conn.close()
