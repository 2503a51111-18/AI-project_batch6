// Wanderly catalogue: 45 destinations / tours, with hotels generated per destination.
// Prices are in INR (₹) per night for a standard room. Photos load from images/<id>.jpg when present,
// otherwise a generated 3D-style scene is shown.
(function () {
  const RAW = [
    // ---- India ----
    { id: 'manali', name: 'Manali', region: 'Himachal Pradesh, India', continent: 'Asia', category: 'Mountains', lat: 32.24, lon: 77.19, days: 5, rating: 4.7, price: 4200, art: 'mountain', palette: ['#0f766e', '#1e3a8a', '#f59e0b'], tagline: 'Pine-scented valleys and snow-capped peaks', highlights: ['Solang Valley adventure sports', 'Old Manali cafes & Hadimba Temple', 'Rohtang Pass day trip', 'Vashisht hot springs'] },
    { id: 'ladakh', name: 'Leh-Ladakh', region: 'Ladakh, India', continent: 'Asia', category: 'Mountains', lat: 34.15, lon: 77.58, days: 7, rating: 4.9, price: 5200, art: 'mountain', palette: ['#7c2d12', '#1e40af', '#fde68a'], tagline: 'Moonscapes, monasteries and high passes', highlights: ['Pangong Lake at sunrise', 'Nubra Valley by double-humped camel', 'Thiksey & Hemis monasteries', 'Khardung La pass drive'] },
    { id: 'goa', name: 'Goa', region: 'Goa, India', continent: 'Asia', category: 'Beaches', lat: 15.3, lon: 74.12, days: 4, rating: 4.6, price: 5600, art: 'beach', palette: ['#0891b2', '#f97316', '#fde68a'], tagline: 'Sun, sand and Portuguese charm', highlights: ['Baga & Palolem beaches', 'Old Goa churches', 'Dudhsagar Falls trek', 'Sunset cruise on the Mandovi'] },
    { id: 'jaipur', name: 'Jaipur', region: 'Rajasthan, India', continent: 'Asia', category: 'Heritage', lat: 26.91, lon: 75.79, days: 4, rating: 4.6, price: 4800, art: 'temple', palette: ['#be185d', '#fb923c', '#fde68a'], tagline: 'The Pink City of palaces and forts', highlights: ['Amber Fort elephant ride', 'Hawa Mahal & City Palace', 'Jantar Mantar observatory', 'Bazaars of Johari & Bapu'] },
    { id: 'udaipur', name: 'Udaipur', region: 'Rajasthan, India', continent: 'Asia', category: 'Heritage', lat: 24.58, lon: 73.71, days: 4, rating: 4.8, price: 7200, art: 'lake', palette: ['#1e3a8a', '#38bdf8', '#fef3c7'], tagline: 'City of lakes and royal marble', highlights: ['Lake Pichola boat ride', 'City Palace museum', 'Sajjangarh Monsoon Palace sunset', 'Jagdish Temple'] },
    { id: 'alleppey', name: 'Kerala Backwaters', region: 'Alleppey, Kerala, India', continent: 'Asia', category: 'Nature', lat: 9.5, lon: 76.33, days: 3, rating: 4.7, price: 6400, art: 'lake', palette: ['#065f46', '#34d399', '#fef9c3'], tagline: 'Houseboats drifting through emerald canals', highlights: ['Overnight houseboat cruise', 'Kathakali performance', 'Village cycling through paddy fields', 'Ayurvedic massage'] },
    { id: 'munnar', name: 'Munnar', region: 'Kerala, India', continent: 'Asia', category: 'Hills', lat: 10.09, lon: 77.06, days: 3, rating: 4.6, price: 4600, art: 'forest', palette: ['#166534', '#a3e635', '#fef08a'], tagline: 'Endless tea estates in the Western Ghats', highlights: ['Tea museum & plantation walk', 'Eravikulam National Park', 'Mattupetty Dam', 'Top Station viewpoint'] },
    { id: 'andaman', name: 'Havelock Island', region: 'Andaman Islands, India', continent: 'Asia', category: 'Islands', lat: 11.97, lon: 92.98, days: 5, rating: 4.8, price: 9800, art: 'island', palette: ['#0e7490', '#22d3ee', '#fde68a'], tagline: 'Turquoise lagoons and coral reefs', highlights: ['Radhanagar Beach sunset', 'Scuba diving & snorkelling', 'Elephant Beach boat trip', 'Glass-bottom boat tour'] },
    { id: 'varanasi', name: 'Varanasi', region: 'Uttar Pradesh, India', continent: 'Asia', category: 'Spiritual', lat: 25.32, lon: 83.01, days: 3, rating: 4.5, price: 3800, art: 'temple', palette: ['#9a3412', '#f97316', '#fde68a'], tagline: 'Ghats, Ganga aarti and timeless lanes', highlights: ['Dawn boat ride on the Ganges', 'Evening Ganga Aarti at Dashashwamedh', 'Sarnath day excursion', 'Silk weaving workshop'] },
    { id: 'rishikesh', name: 'Rishikesh', region: 'Uttarakhand, India', continent: 'Asia', category: 'Adventure', lat: 30.09, lon: 78.27, days: 4, rating: 4.6, price: 4000, art: 'mountain', palette: ['#15803d', '#0ea5e9', '#fef08a'], tagline: 'River rafting and yoga by the Ganges', highlights: ['White-water rafting on the Ganges', 'Laxman Jhula & Ram Jhula', 'Sunrise yoga session', 'Bungee jumping'] },
    { id: 'darjeeling', name: 'Darjeeling', region: 'West Bengal, India', continent: 'Asia', category: 'Hills', lat: 27.04, lon: 88.26, days: 4, rating: 4.5, price: 4300, art: 'mountain', palette: ['#3f6212', '#86efac', '#f1f5f9'], tagline: 'Toy trains and tea gardens under Kanchenjunga', highlights: ['Toy Train ride', 'Tiger Hill sunrise', 'Tea estate tasting', 'Batasia Loop & War Memorial'] },
    { id: 'hampi', name: 'Hampi', region: 'Karnataka, India', continent: 'Asia', category: 'Heritage', lat: 15.34, lon: 76.46, days: 3, rating: 4.5, price: 3500, art: 'desert', palette: ['#b45309', '#fbbf24', '#fef3c7'], tagline: 'Boulder-strewn ruins of a lost empire', highlights: ['Virupaksha Temple', 'Stone Chariot at Vittala Temple', 'Coracle ride on Tungabhadra', 'Sunset from Hemakuta Hill'] },
    { id: 'jaisalmer', name: 'Jaisalmer', region: 'Rajasthan, India', continent: 'Asia', category: 'Desert', lat: 26.92, lon: 70.91, days: 3, rating: 4.6, price: 4100, art: 'desert', palette: ['#b45309', '#fde047', '#fff7ed'], tagline: 'Golden dunes and desert camps', highlights: ['Camel safari at Sam Dunes', 'Jaisalmer Fort at dusk', 'Desert camp with folk music', 'Patwon ki Haveli'] },
    { id: 'gulmarg', name: 'Gulmarg', region: 'Jammu & Kashmir, India', continent: 'Asia', category: 'Snow', lat: 34.05, lon: 74.38, days: 4, rating: 4.7, price: 5800, art: 'snow', palette: ['#1e3a8a', '#e0f2fe', '#f0abfc'], tagline: 'Meadows, gondolas and alpine lakes', highlights: ['Gulmarg Gondola to Kongdoori', 'Skiing & snowboarding', 'Dal Lake shikara ride', 'Pahalgam valley day trip'] },
    { id: 'bhutan', name: 'Paro, Bhutan', region: 'Paro Valley, Bhutan', continent: 'Asia', category: 'Spiritual', lat: 27.43, lon: 89.42, days: 6, rating: 4.8, price: 14000, art: 'mountain', palette: ['#7c2d12', '#fb923c', '#dcfce7'], tagline: "Tiger's Nest monastery and gross national happiness", highlights: ["Hike to Tiger's Nest", 'Punakha Dzong', 'Thimphu weekend market', 'Traditional hot stone bath'] },

    // ---- South & Southeast Asia ----
    { id: 'bali', name: 'Bali', region: 'Indonesia', continent: 'Asia', category: 'Beaches', lat: -8.41, lon: 115.19, days: 6, rating: 4.8, price: 9500, art: 'beach', palette: ['#0d9488', '#f472b6', '#fde68a'], tagline: 'Rice terraces, temples and surf', highlights: ['Tegallalang rice terraces', 'Uluwatu Temple cliff sunset', 'Ubud monkey forest', 'Nusa Penida snorkelling'] },
    { id: 'maldives', name: 'Maldives', region: 'Maldives', continent: 'Asia', category: 'Islands', lat: 3.2, lon: 73.22, days: 5, rating: 4.9, price: 26000, art: 'island', palette: ['#0369a1', '#67e8f9', '#ffffff'], tagline: 'Overwater villas in liquid blue', highlights: ['Overwater villa stay', 'Manta ray snorkel', 'Sandbank picnic dinner', 'Dolphin cruise'] },
    { id: 'singapore', name: 'Singapore', region: 'Singapore', continent: 'Asia', category: 'City', lat: 1.35, lon: 103.82, days: 4, rating: 4.7, price: 16000, art: 'city', palette: ['#7c3aed', '#06b6d4', '#fde68a'], tagline: 'Gardens by the Bay and hawker heaven', highlights: ['Gardens by the Bay Supertrees', 'Marina Bay Sands SkyPark', 'Hawker centre food crawl', 'Sentosa island'] },
    { id: 'bangkok', name: 'Bangkok', region: 'Thailand', continent: 'Asia', category: 'City', lat: 13.75, lon: 100.5, days: 4, rating: 4.5, price: 8500, art: 'temple', palette: ['#b91c1c', '#fbbf24', '#fde68a'], tagline: 'Gilded temples and floating markets', highlights: ['Grand Palace & Wat Pho', 'Damnoen Saduak floating market', 'Chao Phraya river cruise', 'Night street food tour'] },
    { id: 'phuket', name: 'Phuket', region: 'Thailand', continent: 'Asia', category: 'Beaches', lat: 7.88, lon: 98.39, days: 5, rating: 4.6, price: 11000, art: 'beach', palette: ['#0e7490', '#fb7185', '#fde68a'], tagline: 'Limestone karsts and warm bays', highlights: ['Phi Phi Islands speedboat tour', 'Patong nightlife', 'Big Buddha viewpoint', 'James Bond Island kayaking'] },
    { id: 'tokyo', name: 'Tokyo', region: 'Japan', continent: 'Asia', category: 'City', lat: 35.68, lon: 139.69, days: 6, rating: 4.8, price: 17500, art: 'city', palette: ['#1e1b4b', '#f472b6', '#22d3ee'], tagline: 'Neon nights and quiet shrine gardens', highlights: ['Shibuya Crossing & Shinjuku', 'Senso-ji temple at Asakusa', 'Teamlab digital art', 'Tsukiji outer market breakfast'] },
    { id: 'kyoto', name: 'Kyoto', region: 'Japan', continent: 'Asia', category: 'Heritage', lat: 35.01, lon: 135.77, days: 4, rating: 4.9, price: 15500, art: 'temple', palette: ['#831843', '#fda4af', '#fef3c7'], tagline: 'Bamboo groves and geisha districts', highlights: ['Arashiyama bamboo grove', 'Fushimi Inari torii gates', 'Gion evening walk', 'Kinkaku-ji golden pavilion'] },

    // ---- Europe ----
    { id: 'paris', name: 'Paris', region: 'Île-de-France, France', continent: 'Europe', category: 'City', lat: 48.86, lon: 2.35, days: 5, rating: 4.8, price: 19000, art: 'city', palette: ['#1e3a8a', '#fde68a', '#fbcfe8'], tagline: 'Café terraces beneath the Eiffel Tower', highlights: ['Eiffel Tower summit', 'Louvre Museum', 'Seine river cruise', 'Montmartre & Sacré-Cœur'] },
    { id: 'interlaken', name: 'Swiss Alps', region: 'Interlaken, Switzerland', continent: 'Europe', category: 'Mountains', lat: 46.69, lon: 7.87, days: 5, rating: 4.9, price: 22000, art: 'snow', palette: ['#1e3a8a', '#e0f2fe', '#94a3b8'], tagline: 'Glacier peaks and lakeside villages', highlights: ['Jungfraujoch "Top of Europe"', 'Lauterbrunnen waterfalls', 'Lake Thun cruise', 'Paragliding over Interlaken'] },
    { id: 'santorini', name: 'Santorini', region: 'Cyclades, Greece', continent: 'Europe', category: 'Islands', lat: 36.39, lon: 25.46, days: 4, rating: 4.8, price: 21000, art: 'island', palette: ['#1d4ed8', '#f8fafc', '#f97316'], tagline: 'Whitewashed cliffs and caldera sunsets', highlights: ['Oia sunset', 'Caldera catamaran cruise', 'Red Beach & Akrotiri ruins', 'Santo Wines tasting'] },
    { id: 'rome', name: 'Rome', region: 'Lazio, Italy', continent: 'Europe', category: 'Heritage', lat: 41.9, lon: 12.5, days: 4, rating: 4.8, price: 14000, art: 'temple', palette: ['#7c2d12', '#fb923c', '#fef3c7'], tagline: 'Two thousand years in a single walk', highlights: ['Colosseum & Roman Forum', 'Vatican Museums & Sistine Chapel', 'Trevi Fountain', 'Trastevere dinner'] },
    { id: 'venice', name: 'Venice', region: 'Veneto, Italy', continent: 'Europe', category: 'Heritage', lat: 45.44, lon: 12.33, days: 3, rating: 4.7, price: 16500, art: 'lake', palette: ['#0c4a6e', '#38bdf8', '#fbbf24'], tagline: 'Gondolas on canals of glass', highlights: ['Gondola ride on the Grand Canal', 'St Mark’s Basilica', 'Murano glass workshop', 'Burano colourful houses'] },
    { id: 'amalfi', name: 'Amalfi Coast', region: 'Campania, Italy', continent: 'Europe', category: 'Beaches', lat: 40.63, lon: 14.6, days: 4, rating: 4.8, price: 20000, art: 'beach', palette: ['#0f766e', '#fbbf24', '#fde68a'], tagline: 'Cliffside lemon groves above the sea', highlights: ['Positano village walk', 'Ferry to Capri', 'Ravello gardens', 'Limoncello tasting'] },
    { id: 'london', name: 'London', region: 'England, UK', continent: 'Europe', category: 'City', lat: 51.51, lon: -0.13, days: 5, rating: 4.6, price: 17000, art: 'city', palette: ['#1e293b', '#dc2626', '#e2e8f0'], tagline: 'Royal history and world-class theatre', highlights: ['Tower of London & Crown Jewels', 'West End show', 'British Museum', 'Thames river walk'] },
    { id: 'iceland', name: 'Golden Circle', region: 'Reykjavík, Iceland', continent: 'Europe', category: 'Nature', lat: 64.15, lon: -21.94, days: 6, rating: 4.9, price: 19500, art: 'snow', palette: ['#0f172a', '#22c55e', '#a5f3fc'], tagline: 'Waterfalls, geysers and northern lights', highlights: ['Gullfoss waterfall', 'Geysir hot spring area', 'Blue Lagoon bath', 'Northern lights hunt'] },
    { id: 'norway', name: 'Bergen & Fjords', region: 'Norway', continent: 'Europe', category: 'Nature', lat: 60.39, lon: 5.32, days: 5, rating: 4.8, price: 18500, art: 'lake', palette: ['#172554', '#0ea5e9', '#e0f2fe'], tagline: 'Mirror-still fjords and wooden wharves', highlights: ['Bryggen Wharf walk', 'Fjord cruise to Flåm', 'Flåm Railway', 'Preikestolen hike'] },

    // ---- Africa & Middle East ----
    { id: 'cairo', name: 'Giza & Cairo', region: 'Egypt', continent: 'Africa', category: 'Heritage', lat: 29.98, lon: 31.13, days: 4, rating: 4.6, price: 9000, art: 'desert', palette: ['#a16207', '#fde047', '#7dd3fc'], tagline: 'Pyramids at dawn over the Nile', highlights: ['Great Pyramid of Giza', 'Sphinx at sunrise', 'Egyptian Museum', 'Nile felucca ride'] },
    { id: 'petra', name: 'Petra', region: 'Jordan', continent: 'Middle East', category: 'Heritage', lat: 30.33, lon: 35.44, days: 3, rating: 4.8, price: 12000, art: 'desert', palette: ['#9f1239', '#fb7185', '#fed7aa'], tagline: 'A rose-red city carved into cliffs', highlights: ['Treasury at Al-Khazneh', 'Monastery hike', 'Wadi Rum jeep safari', 'Dead Sea float'] },
    { id: 'dubai', name: 'Dubai', region: 'UAE', continent: 'Middle East', category: 'City', lat: 25.2, lon: 55.27, days: 4, rating: 4.7, price: 18000, art: 'city', palette: ['#0f172a', '#f59e0b', '#38bdf8'], tagline: 'Skyline superlatives and desert dunes', highlights: ['Burj Khalifa observation deck', 'Desert safari & dune bashing', 'Dubai Marina dhow cruise', 'Gold & Spice Souks'] },
    { id: 'marrakech', name: 'Marrakech', region: 'Morocco', continent: 'Africa', category: 'Heritage', lat: 31.63, lon: -7.99, days: 4, rating: 4.7, price: 8800, art: 'temple', palette: ['#9a3412', '#f97316', '#fde68a'], tagline: 'Souks, riads and Atlas views', highlights: ['Jemaa el-Fnaa square at night', 'Majorelle Garden', 'Atlas Mountains day trip', 'Hammam experience'] },
    { id: 'capetown', name: 'Cape Town', region: 'Western Cape, South Africa', continent: 'Africa', category: 'Nature', lat: -33.92, lon: 18.42, days: 6, rating: 4.8, price: 13000, art: 'mountain', palette: ['#0c4a6e', '#f59e0b', '#fde68a'], tagline: 'Table Mountain above the Atlantic', highlights: ['Table Mountain cable car', 'Cape Point & penguins at Boulders', 'Winelands tasting', 'Chapman’s Peak drive'] },
    { id: 'serengeti', name: 'Serengeti', region: 'Tanzania', continent: 'Africa', category: 'Wildlife', lat: -2.33, lon: 34.83, days: 5, rating: 4.9, price: 32000, art: 'savanna', palette: ['#92400e', '#fbbf24', '#fef3c7'], tagline: 'Great migration across endless plains', highlights: ['Game drives for the Big Five', 'Ngorongoro Crater', 'Great migration river crossings', 'Maasai village visit'] },
    { id: 'masaimara', name: 'Masai Mara', region: 'Kenya', continent: 'Africa', category: 'Wildlife', lat: -1.5, lon: 35.14, days: 4, rating: 4.9, price: 29000, art: 'savanna', palette: ['#9a3412', '#f59e0b', '#fed7aa'], tagline: 'Big cats and hot-air balloons at dawn', highlights: ['Hot-air balloon safari', 'Sundowner game drive', 'Maasai cultural walk', 'Big cat tracking'] },

    // ---- Americas ----
    { id: 'machupicchu', name: 'Machu Picchu', region: 'Cusco, Peru', continent: 'Americas', category: 'Heritage', lat: -13.16, lon: -72.55, days: 5, rating: 4.9, price: 12500, art: 'mountain', palette: ['#14532d', '#84cc16', '#fef9c3'], tagline: 'Inca citadel lost in the clouds', highlights: ['Sunrise at Machu Picchu', 'Inca Trail segment', 'Sacred Valley of the Incas', 'Rainbow Mountain day hike'] },
    { id: 'rio', name: 'Rio de Janeiro', region: 'Brazil', continent: 'Americas', category: 'Beaches', lat: -22.91, lon: -43.17, days: 5, rating: 4.6, price: 11500, art: 'beach', palette: ['#059669', '#facc15', '#f472b6'], tagline: 'Samba, Sugarloaf and Copacabana', highlights: ['Christ the Redeemer', 'Sugarloaf cable car', 'Copacabana beach walk', 'Samba night in Lapa'] },
    { id: 'newyork', name: 'New York City', region: 'New York, USA', continent: 'Americas', category: 'City', lat: 40.71, lon: -74.01, days: 5, rating: 4.7, price: 21000, art: 'city', palette: ['#111827', '#fbbf24', '#60a5fa'], tagline: 'Skyscrapers, Broadway and Central Park', highlights: ['Empire State Building', 'Broadway show', 'Statue of Liberty ferry', 'Central Park bike ride'] },
    { id: 'grandcanyon', name: 'Grand Canyon', region: 'Arizona, USA', continent: 'Americas', category: 'Nature', lat: 36.11, lon: -112.11, days: 3, rating: 4.8, price: 13500, art: 'desert', palette: ['#9a3412', '#fb923c', '#fde68a'], tagline: 'Layered red rock carved by the Colorado', highlights: ['South Rim sunset', 'Helicopter tour', 'Mule ride to Phantom Ranch', 'Skywalk at Grand Canyon West'] },

    // ---- Oceania ----
    { id: 'sydney', name: 'Sydney', region: 'New South Wales, Australia', continent: 'Oceania', category: 'City', lat: -33.86, lon: 151.21, days: 6, rating: 4.8, price: 18000, art: 'city', palette: ['#0c4a6e', '#f97316', '#fde68a'], tagline: 'Harbour views and Bondi sunrises', highlights: ['Sydney Opera House tour', 'Harbour Bridge climb', 'Bondi to Coogee coastal walk', 'Blue Mountains day trip'] },
    { id: 'queenstown', name: 'Queenstown', region: 'New Zealand', continent: 'Oceania', category: 'Adventure', lat: -45.03, lon: 168.66, days: 6, rating: 4.8, price: 15000, art: 'mountain', palette: ['#1e3a8a', '#22d3ee', '#ecfccb'], tagline: 'Bungy, fjords and alpine lakes', highlights: ['Milford Sound cruise', 'Bungy jump at Kawarau', 'Lake Wakatipu jet boat', 'Skyline gondola sunset'] },
    { id: 'bora', name: 'Bora Bora', region: 'French Polynesia', continent: 'Oceania', category: 'Islands', lat: -16.5, lon: -151.74, days: 5, rating: 4.9, price: 48000, art: 'island', palette: ['#0284c7', '#2dd4bf', '#f0fdfa'], tagline: 'Overwater bungalows and lagoon blues', highlights: ['Overwater bungalow stay', 'Lagoon shark & ray feeding', 'Mount Otemanu hike', 'Private sunset cruise'] },
  ];

  // Hotel generator: three tiers per destination, named by the destination's style
  const STYLE = {
    Beaches: ['Beach Resort', 'Bay Villas', 'Seaside Inn'],
    Islands: ['Lagoon Resort', 'Island Villas', 'Coral Inn'],
    Mountains: ['Mountain Lodge', 'Alpine Retreat', 'Valley Inn'],
    Snow: ['Snow Lodge', 'Alpine Chalet', 'Mountain Inn'],
    Hills: ['Hill Resort', 'Tea Estate Stay', 'Hill Inn'],
    Adventure: ['Adventure Lodge', 'River Retreat', 'Backpacker Inn'],
    Heritage: ['Heritage Haveli', 'Royal Palace Hotel', 'Heritage Inn'],
    Spiritual: ['Riverside Retreat', 'Temple View Hotel', 'Pilgrim Inn'],
    Desert: ['Desert Camp', 'Dune Resort', 'Sand Inn'],
    Wildlife: ['Safari Lodge', 'Bush Camp', 'Savanna Inn'],
    Nature: ['Nature Lodge', 'Lakeside Retreat', 'Trail Inn'],
    City: ['Grand Hotel', 'Skyline Suites', 'Urban Stay'],
  };
  const TIERS = [
    { tier: 'Luxury', stars: 5, mult: 2.4, amenities: ['Infinity pool', 'Spa', 'Breakfast included', 'Airport transfer'] },
    { tier: 'Premium', stars: 4, mult: 1.4, amenities: ['Swimming pool', 'Breakfast', 'Free Wi-Fi', 'Tour desk'] },
    { tier: 'Comfort', stars: 3, mult: 0.85, amenities: ['Free Wi-Fi', 'Café', 'Daily housekeeping'] },
  ];

  const DESTINATIONS = RAW.map((d) => {
    const short = d.name;
    const styles = STYLE[d.category] || STYLE.City;
    const hotels = TIERS.map((t, i) => ({
      id: `${d.id}-h${i + 1}`,
      name: i === 0 ? `The ${short} ${styles[0]}` : i === 1 ? `${short} ${styles[1]}` : `${styles[2]} ${short}`,
      tier: t.tier,
      stars: t.stars,
      rating: Math.min(4.9, +(4.9 - i * 0.35 + (d.rating - 4.6) * 0.5).toFixed(1)),
      pricePerNight: Math.round((d.price * t.mult) / 50) * 50,
      amenities: t.amenities,
    }));
    return Object.assign({}, d, {
      slug: d.id,
      photo: `images/${d.id}.jpg`,
      hotels,
      description: `${d.tagline}. Explore ${d.name} with a curated ${d.days}-day itinerary covering ${d.highlights.slice(0, 2).join(' and ').toLowerCase()}, plus hand-picked stays in every budget.`,
    });
  });

  window.DESTINATIONS = DESTINATIONS;
})();
