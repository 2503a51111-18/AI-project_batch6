# Wanderly

Wanderly is a demo travel-booking site with a 3D globe, 45 destinations, hotel booking with demo money, and an analytics dashboard. All money is in INR (₹) and is demo money only.

## Open it

Open `index.html` in a browser. No server or build step is needed.

## Features

- **Explore:** a 3D globe and a filterable list of 45 destinations. "Booked by me" filter with badges.
- **Trip pages:** photo hero, "Scenes" photo strip (tap any print to open the lightbox), day-by-day itinerary, hotels with photo galleries, and a route map.
- **Directions:** each trip shows a compass card with distance, travel time, and a Google Maps link. Road trips use driving routes. Other trips show a dashed straight flight arc with an approximate time.
- **Trip counter:** the header shows how many trips are booked. It updates on each booking.
- **Trip planner:** build a multi-stop plan with a budget, add or remove stops, and see a route map.
- **Analytics:** Overview, Trips, Receipts (search, CSV export, print), Wallet, and Plans tabs. Receipts feed the analytics.
- **Wallet:** starts at ₹5,00,000 with a welcome credit. Top up with demo wallet, demo card (16-digit check), or demo UPI.

## Sources

- **Destination and gallery photos:** Wikimedia Commons and Wikipedia. Each image's artist and license are in `src/media.js` (`MEDIA.dest`, `MEDIA.gallery`).
- **Hotel photos:** representative Commons photos chosen by destination and price tier. They are **not** photos of the specific fictional hotels.
- **Map tiles:** Esri (World Dark Gray Base, World Street Map, World Imagery) via Leaflet 1.9.4. Attribution is shown on each map.
- **Road routes:** OSRM public routing (`router.project-osrm.org`), computed once and stored in `src/routes.js`. Times are estimates and exclude traffic.
- **Flight routes:** straight great-circle arcs. Flight times are approximate.
- **Globe:** Three.js 0.160.0, bundled with esbuild into `assets/globe.bundle.js`.

## Files

- `index.html`: page shell
- `styles.css`: theme
- `src/app.js`: app logic (routing, booking, wallet, planner, analytics, maps)
- `src/data.js`: destinations and hotels
- `src/media.js`: photos and credits
- `src/routes.js`: precomputed routes
- `src/globe.js`: globe source, bundled into `assets/globe.bundle.js`
- `assets/leaflet/`: Leaflet 1.9.4
- `images/`: destination, gallery, and hotel photos

Demo data only. Nothing is charged, and no real bookings are made.
