import math
import os
import re
from datetime import datetime
from typing import Dict, List, Optional, Tuple

import httpx
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .schemas import ParsedIntent, PlaceItem, ScoredPlace, UserProfile

CATEGORY_SYNONYMS: Dict[str, List[str]] = {
    "cafe": ["cafe", "coffee", "espresso", "latte", "roastery", "bakery", "tea", "brunch"],
    "park": ["park", "garden", "lake", "nature", "walk", "walking", "jog", "jogging", "greenery", "trees"],
    "restaurant": ["restaurant", "food", "eat", "dinner", "lunch", "breakfast", "dosa", "cuisine", "dining", "meal"],
    "museum": ["museum", "gallery", "exhibit", "art", "science", "history", "music"],
    "workspace": ["workspace", "coworking", "work", "study", "laptop", "focus", "meeting"],
    "landmark": ["landmark", "heritage", "palace", "monument", "iconic", "sightseeing", "architecture"],
    "nightlife": ["nightlife", "bar", "pub", "brewery", "beer", "cocktail", "rooftop", "lounge", "drinks"],
    "shopping": ["shopping", "bookstore", "books", "mall", "piazza", "boutique", "shop"],
}

VIBE_KEYWORDS: List[str] = [
    "quiet", "peaceful", "wifi", "wi-fi", "scenic", "romantic", "cozy",
    "lively", "sunset", "rooftop", "outdoor", "courtyard", "art", "books",
    "study", "remote-work", "family-friendly", "budget-friendly", "luxury",
    "photography", "heritage", "lake", "craft-beer", "breakfast", "solo-friendly",
]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def infer_time_of_day(explicit: Optional[str] = None) -> str:
    if explicit and explicit in {"morning", "afternoon", "evening", "night"}:
        return explicit
    hour = datetime.now().hour
    if 5 <= hour < 12:
        return "morning"
    if 12 <= hour < 17:
        return "afternoon"
    if 17 <= hour < 21:
        return "evening"
    return "night"


def parse_query_intent(query: str) -> ParsedIntent:
    lowered = query.lower()
    detected_categories: List[str] = []
    for cat, terms in CATEGORY_SYNONYMS.items():
        if any(re.search(rf"\b{re.escape(term)}\b", lowered) for term in terms):
            detected_categories.append(cat)

    detected_vibes: List[str] = []
    for vibe in VIBE_KEYWORDS:
        normalized = vibe.replace("-", " ")
        if vibe in lowered or normalized in lowered:
            detected_vibes.append("wifi" if vibe == "wi-fi" else vibe)

    max_price: Optional[int] = None
    if any(w in lowered for w in ["cheap", "budget", "affordable", "free", "inexpensive"]):
        max_price = 2
    elif any(w in lowered for w in ["luxury", "upscale", "fine dining", "high end", "high-end"]):
        max_price = 4

    requested_radius: Optional[float] = None
    dist_match = re.search(r"(?:within|under|below|near|<)\s*(\d+(?:\.\d+)?)\s*(?:km|kilometers?)", lowered)
    if dist_match:
        requested_radius = max(0.5, min(100.0, float(dist_match.group(1))))

    requested_time: Optional[str] = None
    if any(w in lowered for w in ["morning", "sunrise", "breakfast"]):
        requested_time = "morning"
    elif any(w in lowered for w in ["afternoon", "lunch"]):
        requested_time = "afternoon"
    elif any(w in lowered for w in ["evening", "sunset"]):
        requested_time = "evening"
    elif any(w in lowered for w in ["night", "late night", "midnight"]):
        requested_time = "night"

    return ParsedIntent(
        detected_categories=list(dict.fromkeys(detected_categories)),
        detected_vibes=list(dict.fromkeys(detected_vibes)),
        max_price_level=max_price,
        requested_radius_km=requested_radius,
        requested_time=requested_time,
    )


def _place_document(place: PlaceItem) -> str:
    parts = [
        place.name,
        place.category,
        place.subcategory or "",
        place.description,
        " ".join(place.tags),
        " ".join(place.amenities),
        place.best_time,
    ]
    return " ".join(parts).lower()


def _bayesian_rating(rating: float, review_count: int, prior: float = 4.2, m: float = 50.0) -> float:
    return (review_count * rating + m * prior) / (review_count + m)


def _compute_tfidf_scores(
    places: List[PlaceItem],
    query_text: str,
    favorite_ids: List[int],
) -> Tuple[np.ndarray, np.ndarray]:
    if not places:
        return np.array([]), np.array([])

    docs = [_place_document(p) for p in places]
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=2000)
    matrix = vectorizer.fit_transform(docs)

    query_scores = np.zeros(len(places))
    if query_text.strip():
        q_vec = vectorizer.transform([query_text.lower()])
        query_scores = cosine_similarity(q_vec, matrix).flatten()

    fav_scores = np.zeros(len(places))
    fav_indices = [idx for idx, p in enumerate(places) if p.id in favorite_ids]
    if fav_indices:
        fav_profile = np.asarray(matrix[fav_indices].mean(axis=0))
        fav_scores = cosine_similarity(fav_profile, matrix).flatten()

    return query_scores, fav_scores


def score_places(
    places: List[PlaceItem],
    latitude: float,
    longitude: float,
    radius_km: float,
    user_profile: UserProfile,
    time_of_day: str,
    query: str = "",
    intent: Optional[ParsedIntent] = None,
    limit: int = 8,
) -> List[ScoredPlace]:
    effective_radius = intent.requested_radius_km if (intent and intent.requested_radius_km) else radius_km
    effective_time = intent.requested_time if (intent and intent.requested_time) else time_of_day

    nearby: List[Tuple[PlaceItem, float]] = []
    for place in places:
        dist = haversine_km(latitude, longitude, place.latitude, place.longitude)
        if dist <= effective_radius:
            nearby.append((place, dist))

    if not nearby:
        return []

    candidate_places = [item[0] for item in nearby]
    profile_text = " ".join(user_profile.preferred_categories + user_profile.preferred_vibes)
    combined_query = f"{query} {profile_text}".strip()

    query_sim, fav_sim = _compute_tfidf_scores(
        candidate_places,
        combined_query,
        user_profile.favorite_place_ids,
    )

    preferred_cats = set(c.lower() for c in user_profile.preferred_categories)
    preferred_vibes = set(v.lower() for v in user_profile.preferred_vibes)
    intent_cats = set(intent.detected_categories) if intent else set()
    intent_vibes = set(intent.detected_vibes) if intent else set()

    scored: List[ScoredPlace] = []
    for idx, (place, dist) in enumerate(nearby):
        reasons: List[str] = []
        place_tags_lower = {t.lower() for t in place.tags} | {a.lower() for a in place.amenities}
        cat_lower = place.category.lower()

        # 1. Proximity (0..1)
        proximity_score = math.exp(-dist / max(effective_radius * 0.65, 1.5))
        if dist <= 2.0:
            reasons.append(f"Very close ({dist:.1f} km away)")
        elif dist <= effective_radius * 0.5:
            reasons.append(f"Nearby ({dist:.1f} km)")

        # 2. Semantic TF-IDF + Favorite Similarity (0..1)
        semantic = float(query_sim[idx])
        fav_affinity = float(fav_sim[idx]) if place.id not in user_profile.favorite_place_ids else 0.35

        # 3. Category & Vibe Alignment (0..1)
        cat_score = 0.0
        if intent_cats:
            if cat_lower in intent_cats:
                cat_score = 1.0
                reasons.append(f"Matches {place.category} request")
        elif cat_lower in preferred_cats:
            cat_score = 0.85
            reasons.append(f"Matches your {place.category} taste")

        vibe_hits = (intent_vibes | preferred_vibes) & place_tags_lower
        vibe_score = min(1.0, len(vibe_hits) * 0.4)
        if vibe_hits:
            formatted = ", ".join(sorted(vibe_hits)[:2])
            reasons.append(f"Great for {formatted}")

        # 4. Bayesian Rating (0..1)
        bayes = _bayesian_rating(place.rating, place.review_count)
        rating_score = max(0.0, min(1.0, (bayes - 3.0) / 2.0))
        if place.rating >= 4.65:
            reasons.append(f"Top rated ({place.rating:.2f}★)")

        # 5. Time-of-Day Fit (0..1)
        if place.best_time == effective_time:
            time_score = 1.0
            reasons.append(f"Ideal for {effective_time}")
        elif place.best_time == "any":
            time_score = 0.6
        else:
            time_score = 0.25

        # 6. Price Fit (0..1)
        target_price = (intent.max_price_level if intent and intent.max_price_level else user_profile.preferred_price_level)
        if target_price is not None:
            if place.price_level <= target_price:
                price_score = 1.0
            else:
                price_score = max(0.1, 1.0 - 0.35 * (place.price_level - target_price))
        else:
            price_score = 0.7

        if query.strip():
            total_score = (
                0.30 * min(1.0, semantic * 1.9)
                + 0.22 * cat_score
                + 0.16 * vibe_score
                + 0.15 * proximity_score
                + 0.10 * rating_score
                + 0.07 * time_score
            )
            if intent and intent.max_price_level and place.price_level > intent.max_price_level:
                total_score *= 0.82
        else:
            total_score = (
                0.24 * proximity_score
                + 0.22 * cat_score
                + 0.18 * rating_score
                + 0.14 * time_score
                + 0.12 * min(1.0, fav_affinity * 1.6)
                + 0.10 * max(vibe_score, price_score * 0.6)
            )

        if not reasons:
            reasons.append(f"Popular {place.category} in {place.city or 'your area'}")

        match_percent = int(round(max(42, min(99, 45 + total_score * 54))))
        ai_note = " · ".join(reasons[:3])

        scored.append(
            ScoredPlace(
                place=place,
                distance_km=round(dist, 2),
                match_score=round(float(total_score), 4),
                match_percent=match_percent,
                reasons=reasons[:4],
                ai_note=ai_note,
            )
        )

    scored.sort(key=lambda item: (item.match_score, -item.distance_km), reverse=True)
    return scored[:limit]


async def generate_ai_summary(
    query: str,
    suggestions: List[ScoredPlace],
    intent: ParsedIntent,
    time_of_day: str,
) -> Tuple[str, str]:
    """Generate a natural-language summary using Gemini/OpenAI if configured, or smart local synthesis."""
    if not suggestions:
        return (
            f"No matching spots were found within your current search radius for \"{query}\". Try expanding the distance slider or importing nearby OpenStreetMap places.",
            "local-hybrid-tfidf",
        )

    top_names = ", ".join(s.place.name for s in suggestions[:3])
    top = suggestions[0]
    fallback_summary = (
        f"For \"{query}\" ({time_of_day}), top picks include {top_names}. "
        f"Leading match: {top.place.name} ({top.match_percent}% match, {top.distance_km} km away) — {top.ai_note}."
    )

    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_key:
        try:
            places_ctx = "\n".join(
                f"- {s.place.name} ({s.place.category}, {s.distance_km} km, {s.place.rating}★, tags: {', '.join(s.place.tags[:4])})"
                for s in suggestions[:4]
            )
            prompt = (
                f"User query: '{query}' (time: {time_of_day}).\n"
                f"Top ranked places:\n{places_ctx}\n"
                "Write a helpful 2-sentence location recommendation summary explaining why these places fit."
            )
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    text = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [{}])[0]
                        .get("text", "")
                        .strip()
                    )
                    if text:
                        return text, "gemini-hybrid"
        except Exception:
            pass

    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if openai_key:
        try:
            places_ctx = "\n".join(
                f"- {s.place.name} ({s.place.category}, {s.distance_km} km, {s.place.rating}★)"
                for s in suggestions[:4]
            )
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [
                            {"role": "system", "content": "You are GeoExplore AI, a concise local discovery assistant."},
                            {"role": "user", "content": f"Query: {query} ({time_of_day}). Places:\n{places_ctx}\nSummarize best picks in 2 concise sentences."},
                        ],
                        "max_tokens": 140,
                    },
                )
                if resp.status_code == 200:
                    text = resp.json()["choices"][0]["message"]["content"].strip()
                    if text:
                        return text, "openai-hybrid"
        except Exception:
            pass

    return fallback_summary, "local-hybrid-tfidf"
