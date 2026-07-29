# WhiskyAnalytics

Interactive application for exploring whisky flavour profiles with spider (radar) diagrams and nearest-neighbour matching.

## Features

- **Radar / spider charts** of 16 flavour attributes (Sulphuric, Woody, Smoky, Spicy, Herbal, Winey, Nutty, Malty, Caramel, Floral, Grassy, Astringent, Leather, Fruity, Honey, Peaty).
- **Editable profile**: set each flavour intensity from 1–5 via sliders; the radar updates live.
- **Selective matching**: un-check any flavour to ignore it when searching for similar whiskies.
- **Nearest-neighbour engine**: Euclidean distance over the selected dimensions returns the 5 closest whiskies from the database.
- **Google search buttons**: one-click search for the whisky itself or its distillery.
- **Browse & filter** the full collection (84 expressions) by name or distillery.

## Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Python 3.10+, FastAPI, NumPy        |
| Frontend | Vanilla JS, Chart.js, Tailwind CSS  |
| Data     | JSON extracted from original DBF    |

## Quick start

```bash
# Clone
git clone https://github.com/csviragh/WhiskyAnalytics.git
cd WhiskyAnalytics

# Install dependencies
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Run
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open http://localhost:8000

API docs (Swagger): http://localhost:8000/docs

## Project layout

```
WhiskyAnalytics/
├── app/
│   ├── main.py           # FastAPI application & matching logic
│   └── data/
│       └── whiskies.json # 84 whisky records + inferred distilleries
├── static/
│   ├── index.html
│   └── app.js
├── requirements.txt
└── README.md
```

## API overview

| Endpoint              | Method | Description                                      |
|-----------------------|--------|--------------------------------------------------|
| `/api/whiskies`       | GET    | List / filter whiskies                           |
| `/api/whiskies/{id}`  | GET    | Single whisky detail                             |
| `/api/nearest`        | POST   | Body: `{ profile, selected?, top_k? }` → top-k  |
| `/api/flavors`        | GET    | Ordered list of flavour attribute names          |
| `/api/health`         | GET    | Health check                                     |

### Example nearest request

```json
{
  "profile": {
    "SMOKY": 5,
    "PEATY": 4,
    "FRUITY": 2,
    "HONEY": 3
  },
  "selected": ["SMOKY", "PEATY", "FRUITY", "HONEY"],
  "top_k": 5
}
```

Only the attributes listed in `selected` (or present in `profile` when `selected` is omitted) participate in the distance calculation.

## Data notes

- Source: original `whiskies.dbf` (84 records).
- Flavour scores are integers in the range 1–5 (some attributes never reach the theoretical maximum in this dataset).
- Distillery names are inferred from the expression name with a small set of manual corrections.
- Price is stored as a numeric value (currency assumed GBP based on original data).

## Licence

Private repository – all rights reserved.
