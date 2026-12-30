from app.recommender import haversine_km, parse_query_intent, score_places
from app.schemas import PlaceItem, UserProfile


def _sample_places():
    return [
        PlaceItem(
            id=1,
            name="Quiet Roastery",
            category="cafe",
            description="Quiet specialty coffee shop with fast wifi and power outlets for remote work.",
            latitude=12.9784,
            longitude=77.6408,
            rating=4.7,
            review_count=200,
            price_level=2,
            tags=["coffee", "quiet", "wifi", "study"],
            amenities=["Wi-Fi", "Power Outlets"],
            best_time="morning",
        ),
        PlaceItem(
            id=2,
            name="Roaring Brewpub",
            category="nightlife",
            description="Loud craft beer brewery with live DJ and late night snacks.",
            latitude=12.9791,
            longitude=77.6407,
            rating=4.5,
            review_count=500,
            price_level=3,
            tags=["craft-beer", "lively", "nightlife"],
            amenities=["Full Bar"],
            best_time="night",
        ),
        PlaceItem(
            id=3,
            name="Distant Botanic Park",
            category="park",
            description="Peaceful lake and walking trails.",
            latitude=12.9507,
            longitude=77.5848,
            rating=4.8,
            review_count=1200,
            price_level=1,
            tags=["nature", "lake", "quiet"],
            amenities=["Walking Paths"],
            best_time="morning",
        ),
    ]


def test_haversine_distance_sanity():
    dist = haversine_km(12.9716, 77.5946, 12.9784, 77.6408)
    assert 4.5 < dist < 5.5


def test_parse_query_intent_extracts_categories_vibes_and_distance():
    intent = parse_query_intent("quiet coffee shop with wifi under 3 km in the morning")
    assert "cafe" in intent.detected_categories
    assert "quiet" in intent.detected_vibes
    assert "wifi" in intent.detected_vibes
    assert intent.requested_radius_km == 3.0
    assert intent.requested_time == "morning"


def test_score_places_prioritizes_matching_ai_query():
    places = _sample_places()
    intent = parse_query_intent("quiet coffee with wifi for studying within 6 km")
    results = score_places(
        places=places,
        latitude=12.9780,
        longitude=77.6400,
        radius_km=10.0,
        user_profile=UserProfile(),
        time_of_day="morning",
        query="quiet coffee with wifi for studying within 6 km",
        intent=intent,
    )
    assert len(results) >= 1
    assert results[0].place.name == "Quiet Roastery"
    assert results[0].match_percent >= 70
