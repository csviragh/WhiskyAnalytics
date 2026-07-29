"""
WhiskyAnalytics – FastAPI backend
Provides whisky data and nearest-neighbour matching on flavour profiles.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import List, Optional

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

DATA_PATH = Path(__file__).parent / "data" / "whiskies.json"

FLAVOR_ATTRIBUTES = [
    "SULPHURIC",
    "WOODY",
    "SMOKY",
    "SPICY",
    "HERBAL",
    "WINEY",
    "NUTTY",
    "MALTY",
    "CARAMEL",
    "FLORAL",
    "GRASSY",
    "ASTRINGENT",
    "LEATHER",
    "FRUITY",
    "HONEY",
    "PEATY",
]


def load_whiskies() -> list[dict]:
    with open(DATA_PATH, encoding="utf-8") as fh:
        records = json.load(fh)
    # Attach stable integer IDs
    for idx, rec in enumerate(records):
        rec["id"] = idx
    return records


WHISKIES: list[dict] = load_whiskies()

# Pre-build flavour matrix for fast distance computation (shape: n x 16)
FLAVOR_MATRIX = np.array(
    [[w.get(attr, 0.0) or 0.0 for attr in FLAVOR_ATTRIBUTES] for w in WHISKIES],
    dtype=np.float64,
)

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------


class FlavorProfile(BaseModel):
    """User-supplied flavour vector (values 1–5). Missing keys are ignored."""

    SULPHURIC: Optional[float] = Field(None, ge=1, le=5)
    WOODY: Optional[float] = Field(None, ge=1, le=5)
    SMOKY: Optional[float] = Field(None, ge=1, le=5)
    SPICY: Optional[float] = Field(None, ge=1, le=5)
    HERBAL: Optional[float] = Field(None, ge=1, le=5)
    WINEY: Optional[float] = Field(None, ge=1, le=5)
    NUTTY: Optional[float] = Field(None, ge=1, le=5)
    MALTY: Optional[float] = Field(None, ge=1, le=5)
    CARAMEL: Optional[float] = Field(None, ge=1, le=5)
    FLORAL: Optional[float] = Field(None, ge=1, le=5)
    GRASSY: Optional[float] = Field(None, ge=1, le=5)
    ASTRINGENT: Optional[float] = Field(None, ge=1, le=5)
    LEATHER: Optional[float] = Field(None, ge=1, le=5)
    FRUITY: Optional[float] = Field(None, ge=1, le=5)
    HONEY: Optional[float] = Field(None, ge=1, le=5)
    PEATY: Optional[float] = Field(None, ge=1, le=5)


class NearestRequest(BaseModel):
    profile: FlavorProfile
    """Only these attributes participate in the distance calculation.
    If empty, every attribute present in the profile is used.
    """
    selected: Optional[List[str]] = None
    top_k: int = Field(5, ge=1, le=20)


class WhiskyOut(BaseModel):
    id: int
    NAME: str
    DISTILLERY: str
    ALCOHOL: Optional[float] = None
    PRICE: Optional[float] = None
    SCORE: Optional[float] = None
    AGE: Optional[float] = None
    flavors: dict
    distance: Optional[float] = None


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="WhiskyAnalytics",
    description="Flavour-profile matching and radar-chart data for whiskies",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

STATIC_DIR = Path(__file__).parent.parent / "static"
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def root():
    index = STATIC_DIR / "index.html"
    if index.exists():
        return FileResponse(index)
    return {"message": "WhiskyAnalytics API – open /docs for interactive docs"}


@app.get("/api/flavors")
def list_flavors():
    """Return the ordered list of flavour attributes used by the radar chart."""
    return {"flavors": FLAVOR_ATTRIBUTES}


@app.get("/api/whiskies")
def list_whiskies(
    q: Optional[str] = Query(None, description="Optional name/distillery filter"),
) -> list[dict]:
    """Return all whiskies (optionally filtered by free-text query)."""
    results = WHISKIES
    if q:
        q_lower = q.lower()
        results = [
            w
            for w in WHISKIES
            if q_lower in w["NAME"].lower() or q_lower in w.get("DISTILLERY", "").lower()
        ]
    return [
        {
            "id": w["id"],
            "NAME": w["NAME"],
            "DISTILLERY": w.get("DISTILLERY", ""),
            "ALCOHOL": w.get("ALCOHOL"),
            "PRICE": w.get("PRICE"),
            "SCORE": w.get("SCORE"),
            "AGE": w.get("AGE"),
            "flavors": {attr: w.get(attr) for attr in FLAVOR_ATTRIBUTES},
        }
        for w in results
    ]


@app.get("/api/whiskies/{whisky_id}")
def get_whisky(whisky_id: int) -> dict:
    if whisky_id < 0 or whisky_id >= len(WHISKIES):
        raise HTTPException(status_code=404, detail="Whisky not found")
    w = WHISKIES[whisky_id]
    return {
        "id": w["id"],
        "NAME": w["NAME"],
        "DISTILLERY": w.get("DISTILLERY", ""),
        "ALCOHOL": w.get("ALCOHOL"),
        "PRICE": w.get("PRICE"),
        "SCORE": w.get("SCORE"),
        "AGE": w.get("AGE"),
        "flavors": {attr: w.get(attr) for attr in FLAVOR_ATTRIBUTES},
    }


@app.post("/api/nearest")
def find_nearest(req: NearestRequest) -> list[dict]:
    """
    Find the top-k whiskies whose flavour profile is closest to the supplied
    vector.  Only the attributes listed in `selected` (or present in the
    profile) are used for the Euclidean distance.
    """
    profile = req.profile.model_dump(exclude_none=True)
    if not profile:
        raise HTTPException(status_code=400, detail="At least one flavour value is required")

    # Resolve which dimensions to use
    if req.selected:
        dims = [a for a in req.selected if a in FLAVOR_ATTRIBUTES and a in profile]
    else:
        dims = [a for a in FLAVOR_ATTRIBUTES if a in profile]

    if not dims:
        raise HTTPException(
            status_code=400,
            detail="No valid selected flavour attributes overlap with the supplied profile",
        )

    dim_indices = [FLAVOR_ATTRIBUTES.index(d) for d in dims]
    query_vec = np.array([profile[d] for d in dims], dtype=np.float64)

    # Sub-matrix of selected columns
    sub = FLAVOR_MATRIX[:, dim_indices]
    # Euclidean distance
    dists = np.linalg.norm(sub - query_vec, axis=1)

    # Top-k indices (ascending distance)
    top_idx = np.argsort(dists)[: req.top_k]

    results = []
    for i in top_idx:
        w = WHISKIES[int(i)]
        results.append(
            {
                "id": w["id"],
                "NAME": w["NAME"],
                "DISTILLERY": w.get("DISTILLERY", ""),
                "ALCOHOL": w.get("ALCOHOL"),
                "PRICE": w.get("PRICE"),
                "SCORE": w.get("SCORE"),
                "AGE": w.get("AGE"),
                "flavors": {attr: w.get(attr) for attr in FLAVOR_ATTRIBUTES},
                "distance": float(round(dists[i], 4)),
            }
        )
    return results


@app.get("/api/health")
def health():
    return {"status": "ok", "whiskies": len(WHISKIES)}
