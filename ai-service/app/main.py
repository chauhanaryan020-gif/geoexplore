import os
from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .db import fetch_places_from_mysql, fetch_user_profile_from_mysql
from .recommender import (
    generate_ai_summary,
    infer_time_of_day,
    parse_query_intent,
    score_places,
)
from .schemas import (
    AISuggestRequest,
    AISuggestResponse,
    PlaceItem,
    RecommendRequest,
    RecommendResponse,
)

app = FastAPI(
    title="GeoExplore AI Recommender Service",
    description="Hybrid TF-IDF, geo-proximity, and contextual place recommendation microservice.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "geoexplore-ai",
        "llm_configured": bool(os.getenv("GEMINI_API_KEY") or os.getenv("OPENAI_API_KEY")),
    }


def _resolve_places_and_profile(
    places: List[PlaceItem] | None,
    latitude: float,
    longitude: float,
    radius_km: float,
    user_profile,
):
    resolved_places = places
    if resolved_places is None:
        try:
            resolved_places = fetch_places_from_mysql(latitude, longitude, radius_km)
        except Exception as exc:
            raise HTTPException(status_code=503, detail=f"MySQL fetch failed: {exc}") from exc

    resolved_profile = user_profile
    if (
        user_profile.user_id
        and not user_profile.preferred_categories
        and not user_profile.favorite_place_ids
    ):
        try:
            db_profile = fetch_user_profile_from_mysql(user_profile.user_id)
            if db_profile:
                resolved_profile = db_profile
        except Exception:
            pass

    return resolved_places, resolved_profile


@app.post("/recommend", response_model=RecommendResponse)
def recommend_places(payload: RecommendRequest):
    time_of_day = infer_time_of_day(payload.time_of_day)
    places, profile = _resolve_places_and_profile(
        payload.places,
        payload.latitude,
        payload.longitude,
        payload.radius_km,
        payload.user_profile,
    )

    recommendations = score_places(
        places=places,
        latitude=payload.latitude,
        longitude=payload.longitude,
        radius_km=payload.radius_km,
        user_profile=profile,
        time_of_day=time_of_day,
        limit=payload.limit,
    )

    return RecommendResponse(
        recommendations=recommendations,
        time_of_day=time_of_day,
        engine="hybrid-geo-tfidf",
    )


@app.post("/ai-suggest", response_model=AISuggestResponse)
async def ai_suggest_places(payload: AISuggestRequest):
    intent = parse_query_intent(payload.query)
    effective_radius = intent.requested_radius_km or payload.radius_km
    time_of_day = infer_time_of_day(intent.requested_time or payload.time_of_day)

    places, profile = _resolve_places_and_profile(
        payload.places,
        payload.latitude,
        payload.longitude,
        effective_radius,
        payload.user_profile,
    )

    suggestions = score_places(
        places=places,
        latitude=payload.latitude,
        longitude=payload.longitude,
        radius_km=effective_radius,
        user_profile=profile,
        time_of_day=time_of_day,
        query=payload.query,
        intent=intent,
        limit=payload.limit,
    )

    summary, engine = await generate_ai_summary(payload.query, suggestions, intent, time_of_day)

    return AISuggestResponse(
        query=payload.query,
        summary=summary,
        parsed_intent=intent,
        suggestions=suggestions,
        engine=engine,
    )
