from typing import List, Optional
from pydantic import BaseModel, Field


class PlaceItem(BaseModel):
    id: int
    name: str
    category: str
    subcategory: Optional[str] = None
    description: str = ""
    address: str = ""
    city: str = ""
    latitude: float
    longitude: float
    rating: float = 4.0
    review_count: int = 0
    price_level: int = 2
    tags: List[str] = Field(default_factory=list)
    amenities: List[str] = Field(default_factory=list)
    opening_hours: Optional[str] = None
    best_time: str = "any"
    image_url: Optional[str] = None
    is_favorite: bool = False


class UserProfile(BaseModel):
    user_id: Optional[int] = None
    preferred_categories: List[str] = Field(default_factory=list)
    preferred_vibes: List[str] = Field(default_factory=list)
    preferred_price_level: Optional[int] = None
    favorite_place_ids: List[int] = Field(default_factory=list)


class RecommendRequest(BaseModel):
    latitude: float
    longitude: float
    radius_km: float = Field(default=10.0, ge=0.2, le=100.0)
    limit: int = Field(default=8, ge=1, le=50)
    time_of_day: Optional[str] = None
    user_profile: UserProfile = Field(default_factory=UserProfile)
    places: Optional[List[PlaceItem]] = None


class AISuggestRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=400)
    latitude: float
    longitude: float
    radius_km: float = Field(default=10.0, ge=0.2, le=100.0)
    limit: int = Field(default=6, ge=1, le=30)
    time_of_day: Optional[str] = None
    user_profile: UserProfile = Field(default_factory=UserProfile)
    places: Optional[List[PlaceItem]] = None


class ScoredPlace(BaseModel):
    place: PlaceItem
    distance_km: float
    match_score: float
    match_percent: int
    reasons: List[str]
    ai_note: str


class ParsedIntent(BaseModel):
    detected_categories: List[str] = Field(default_factory=list)
    detected_vibes: List[str] = Field(default_factory=list)
    max_price_level: Optional[int] = None
    requested_radius_km: Optional[float] = None
    requested_time: Optional[str] = None


class RecommendResponse(BaseModel):
    recommendations: List[ScoredPlace]
    time_of_day: str
    engine: str


class AISuggestResponse(BaseModel):
    query: str
    summary: str
    parsed_intent: ParsedIntent
    suggestions: List[ScoredPlace]
    engine: str
