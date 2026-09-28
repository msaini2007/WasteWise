# WasteWise — Smart Waste Intelligence

WasteWise is a frontend-first Smart India Hackathon prototype for intelligent waste segregation, citizen reporting, fleet tracking and sanitation operations.

## What works locally

- AI-style waste classification using the connected Teachable Machine model when available, with a deterministic browser fallback when the model is unavailable.
- Camera capture and image upload.
- Scan history stored in `localStorage`.
- Citizen waste reports with GPS/map-pin location and photo preview.
- Reports, statuses, assignments and emergency dispatch state shared across pages through `localStorage`.
- Interactive Leaflet map with bins, reports, GPS and truck simulation.
- Dashboard charts and KPIs derived from local report/bin state.
- CSV export.
- Responsive themes and redesigned WasteWise branding.

## Run

Use a local web server (recommended because camera/GPS permissions work more reliably on `localhost`):

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`.

## Data

This prototype intentionally stores data locally in the browser. No backend or Firebase project is required for the demo. Use the **Reset Demo Data** action on the dashboard if you need to restore the seeded state.

## Important

The fallback classifier is a demo classifier, not a production computer-vision model. For an actual SIH deployment, replace it with a trained and validated model/API and connect the state layer to a backend.
