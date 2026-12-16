-- Indian localization: default timezone Asia/Kolkata, convert showcase USD grants/metrics to INR,
-- and localize existing showcase records on deployed databases idempotently.

ALTER TABLE user_profiles ALTER COLUMN timezone SET DEFAULT 'Asia/Kolkata';

UPDATE user_profiles
SET timezone = 'Asia/Kolkata'
WHERE timezone IN ('UTC', 'America/Los_Angeles', 'America/Chicago', 'America/New_York');

-- Update seeded builder & org-lead locations cleanly
UPDATE user_profiles SET display_name = 'Kavita Deshpande', headline = 'Platform operations and security oversight lead', biography = 'Managed urban local body e-Governance migrations in Karnataka before stepping into governance review.', location = 'Bengaluru, KA' WHERE username = 'platform-admin';
UPDATE user_profiles SET display_name = 'Rohan Kulkarni', headline = 'Community standards and brief clarity reviewer', biography = 'Former civic procurement reviewer checking challenge rubrics, DPDP data clauses, and safety reports.', location = 'Pune, MH' WHERE username = 'trust-reviewer';
UPDATE user_profiles
SET display_name = 'Meera Nair',
    headline = 'Disaster preparedness coordinator for coastal flood relief camps',
    biography = 'Twelve years coordinating monsoon school shelter camps, relief ration stock, and volunteer intake desks.',
    location = 'Kochi, KL',
    portfolio_links = '[{"label":"Relief Cell","url":"https://keralarelief.example.in"}]'::jsonb
WHERE username = 'rachel-morales';
UPDATE user_profiles SET display_name = 'Dr. Rajeshwar Kulkarni', headline = 'Field hydrology engineer for rain-fed check-dam gauging stations', biography = 'Maintains 28 nala silt and water-level loggers across Sahyadri watersheds and trains panchayat monitors.', location = 'Pune, MH', portfolio_links = '[{"label":"Basin Logs","url":"https://sahyadri-gauges.example.in"}]'::jsonb WHERE username = 'kenji-takahashi';
UPDATE user_profiles SET headline = 'Assistive technology coordinator for VidyaSetu schools', biography = 'Helps Class 11-12 teachers turn static NCERT science diagrams into tactile and keyboard-navigable study aids.', location = 'Chennai, TN', portfolio_links = '[{"label":"School Lab","url":"https://vidyasetu.example.in"}]'::jsonb WHERE username = 'deepa-subramanian';
UPDATE user_profiles SET display_name = 'Karthik Hegde', headline = 'City bus feeder infrastructure and depot schedule planner', biography = 'Works on accessible kerb-height bus bays, shaded stop shelters, and e-bus charger scheduling.', location = 'Bengaluru, KA', portfolio_links = '[{"label":"Mobility Data","url":"https://nammamobility.example.in"}]'::jsonb WHERE username = 'owen-gallagher';
UPDATE user_profiles SET display_name = 'Dr. Farhana Siddiqui', headline = 'Primary health centre coordinator managing ASHA and interpreter schedules', biography = 'Runs mohalla clinic shift rosters and heat-relief triage improvements without storing patient charts.', location = 'Lucknow, UP', portfolio_links = '[{"label":"PHC Notes","url":"https://arogyaseva.example.in"}]'::jsonb WHERE username = 'hannah-almansoor';
UPDATE user_profiles SET display_name = 'Harpreet Singh Gill', headline = 'Farmer producer co-op cold-room and dairy chiller maintenance lead', biography = 'Keeps solar walk-in milk chillers and mandi cold storage monitors running across rural Punjab.', location = 'Ludhiana, PB', portfolio_links = '[{"label":"Cold-Chain Notes","url":"https://krishisheet.example.in"}]'::jsonb WHERE username = 'benny-kowalski';

UPDATE user_profiles SET headline = 'Backend & offline-sync developer working with civic nonprofits', biography = 'Eight years building Java/Spring APIs and PostgreSQL tools for block-level intake desks on flaky mobile networks.', location = 'Bengaluru, KA' WHERE username = 'maya-krishnan';
UPDATE user_profiles SET headline = 'UI engineer focused on GIGW/WCAG 2.2 keyboard navigation & low-bandwidth React', biography = 'Rebuilds public service forms for screen-reader users and entry-level library machines; tests regularly with NVDA.', location = 'Pune, MH', portfolio_links = '[{"label":"A11y Log","url":"https://arjun-a11y.example.in"}]'::jsonb WHERE username = 'arjun-deshmukh';
UPDATE user_profiles SET display_name = 'Ananya Chatterjee', headline = 'Hydrology data analyst & civic GIS script author', biography = 'Turns ward-level CSVs, bus feeder timetables, and watershed logger exports into transparent open maps.', location = 'Kolkata, WB' WHERE username = 'sofia-alvarez';
UPDATE user_profiles SET display_name = 'Vikramaditya Joshi', headline = 'Low-power ESP32/IN865 firmware developer & KiCad board designer', biography = 'Builds solar and coin-cell telemetry loggers tested for monsoon humidity and voltage swings.', location = 'Ahmedabad, GJ' WHERE username = 'liam-gallagher';
UPDATE user_profiles SET display_name = 'Nandini Iyer', headline = 'Service designer simplifying relief-camp & ITI paper checklists', biography = 'Shadows ASHA workers, shelter coordinators, and co-op staff before sketching a single screen.', location = 'Chennai, TN', portfolio_links = '[{"label":"Field Notes","url":"https://nandiniiyer.example.in"}]'::jsonb WHERE username = 'hana-sato';
UPDATE user_profiles SET display_name = 'Siddharth Menon', headline = 'Application security engineer focused on offline browser storage & DPDP hygiene', biography = 'Audits shared clinic terminals, CSV formula safety, and token-rotation APIs.', location = 'Thiruvananthapuram, KL', portfolio_links = '[{"label":"Security Notes","url":"https://menonsec.example.in"}]'::jsonb WHERE username = 'noah-boateng';
UPDATE user_profiles SET display_name = 'Prerna Joshi', headline = 'Former ITI workshop instructor & multilingual curriculum writer', biography = 'Converts dense safety checklists and Class 6-8 maths worksheets into low-ink Hindi/English PDFs.', location = 'Jaipur, RJ', portfolio_links = '[{"label":"Curriculum Pack","url":"https://prernajoshi.example.in"}]'::jsonb WHERE username = 'clara-beaumont';
UPDATE user_profiles SET display_name = 'Imran Qureshi', headline = 'Python & SQL engineer optimizing e-bus charging & municipal SLA queues', biography = 'Writes deterministic ToD tariff charging schedules and civic portal bottleneck diagnostics.', location = 'Hyderabad, TS' WHERE username = 'tomasz-zielinski';

-- Update showcase organizations by immutable slug
UPDATE organizations
SET name = 'Coastal & Flood Relief Cell Kerala',
    description = 'Disaster preparedness office coordinating monsoon relief camps in schools, supply depots, and volunteer check-in desks.',
    website = 'https://keralarelief.example.in'
WHERE slug = 'metro-king-housing';

UPDATE organizations
SET name = 'Sahyadri Watershed Trust',
    description = 'Community watershed cooperative maintaining check-dam gauges, silt turbidity nodes, and small-farm irrigation intakes.',
    website = 'https://sahyadriwater.example.in'
WHERE slug = 'willamette-water';

UPDATE organizations
SET name = 'VidyaSetu Open School Collective',
    description = 'Nineteen-school cooperative developing accessible STEM diagrams, Bharati Braille proofing utilities, and ITI shop checklists.',
    website = 'https://vidyasetu.example.in'
WHERE slug = 'cedar-valley-coop';

UPDATE organizations
SET name = 'Namma Transit Mobility Lab',
    description = 'Urban bus and paratransit operations group improving accessible bus bays, shaded waiting shelters, and e-bus depot charging.',
    website = 'https://nammamobility.example.in'
WHERE slug = 'eastport-transit';

UPDATE organizations
SET name = 'ArogyaSeva Mohalla Clinics',
    description = 'Primary health centre network coordinating multilingual clinic volunteers and summer heat-wave waiting spaces.',
    website = 'https://arogyaseva.example.in'
WHERE slug = 'southside-clinics';

UPDATE organizations
SET name = 'KrishiSheet Rural Cold-Chain Co-op',
    description = 'Farmer producer cooperative operating solar walk-in milk chillers, PHC cold rooms, and mandi logistics.',
    website = 'https://krishisheet.example.in'
WHERE slug = 'prairie-cold-coop';

-- Convert all existing USD challenge grants to realistic INR grants (paise: ₹1 = 100)
UPDATE challenges SET
    title = 'Monsoon Relief Shelter Intake & Bed Count Roster (Offline Tablet Mode)',
    summary = 'Replace paper registers at monsoon relief camps in schools with an offline-ready Android tablet intake tool that syncs safely when mobile data returns.',
    problem_statement = 'During heavy monsoon flooding, school relief camps lose 4G coverage and run on shared Android tablets. Volunteers currently hand-write family intake sheets and re-enter totals at the taluk desk next morning, causing delayed ration and cot dispatches.',
    reward_description = 'Civic emergency operations mini-grant arranged directly by Coastal & Flood Relief Cell Kerala',
    reward_currency = 'INR',
    reward_amount_minor = 28000000
WHERE slug = 'offline-first-shelter-intake-ledger';

UPDATE challenges SET
    title = 'LoRaWAN IN865 Storm-Drain Silt & Turbidity Probe Under Rs 4,500/Node',
    summary = 'Build an open-hardware optical backscatter node tuned for India IN865 MHz to warn panchayat water committees when check-dam silt spikes overnight.',
    problem_statement = 'Imported continuous turbidity probes cost Rs 1,10,000 apiece and choke on agricultural runoff within a week. Rural watershed trusts need a low-cost submerged optical pair on IN865 LoRaWAN that village operators can wipe clean with a brush.',
    desired_outcome = 'KiCad PCB schematics, C/Python sleep firmware lasting 90 days on a solar 18650 pack, and 72-hour mud-bucket calibration logs.',
    constraints_text = 'BOM must stay under Rs 4,500 at 50-unit batches on Robu/Indian parts lists; IN865 (865-867 MHz) ISM band; deep sleep under 120 uA; IP65 connector housing.',
    reward_description = 'Field pilot parts stipend from Sahyadri Watershed Trust',
    reward_currency = 'INR',
    reward_amount_minor = 35000000
WHERE slug = 'lorawan-storm-drain-silt-probe';

UPDATE challenges SET
    summary = 'Give visually impaired Class 11-12 NCERT Chemistry students semantic keyboard navigation over reaction diagrams currently trapped inside PNG sheets.',
    problem_statement = 'School chemistry quizzes routinely embed cropped reaction PNGs with two words of alt text, leaving visually impaired students dependent on scribes during timed tests.',
    reward_description = 'Open curriculum accessibility fellowship',
    reward_currency = 'INR',
    reward_amount_minor = 15000000
WHERE slug = 'keyboard-chemistry-diagram-navigator';

UPDATE challenges SET
    title = 'City Bus Stop Shade Deficit & Heat Exposure Priority Map',
    problem_statement = 'Civic horticultural drives plant avenue trees in uniform stretches instead of prioritizing exposed concrete bus bays where commuters wait 20 minutes in 42C summer afternoons.',
    reward_currency = 'INR'
WHERE slug = 'bus-stop-shade-heat-exposure-map';

UPDATE challenges SET
    title = 'Municipal Building Plan Approval & SLA Bottleneck Analyzer',
    summary = 'Pinpoint which setback and fire-NOC checklists send single-window residential building permits into three-month resubmission loops.',
    problem_statement = 'Small homeowners submitting single-window municipal building plans get bounced between zoning, drainage, and fire cells without clear consolidated correction codes, delaying approvals past 75 days.',
    constraints_text = 'All owner names, phone numbers, and plot door numbers must be stripped on import before persistence.',
    reward_description = 'Civic governance reporting stipend',
    reward_currency = 'INR',
    reward_amount_minor = 17500000
WHERE slug = 'adu-permit-bottleneck-diagnostics';

UPDATE challenges SET
    title = 'Bilingual ITI Workshop Sign-Off & Tool Safety Checklist',
    summary = 'Let evening fitter and electrician ITI instructors record safety pass-offs on phones in English and Hindi/Tamil without workshop Wi-Fi.',
    problem_statement = 'ITI instructors tick electrical lockout-tagout and lathe safety checks on oiled paper sheets across two language batches, spending two hours re-typing attendance every Friday.',
    reward_description = 'Vocational curriculum micro-grant',
    reward_currency = 'INR',
    reward_amount_minor = 9500000
WHERE slug = 'bilingual-trade-shop-signoff-sheets';

UPDATE challenges SET
    title = 'Mohalla Clinic Hindi & Regional Language Volunteer Shift Matrix',
    summary = 'Coordinate volunteer patient-navigation helpers across five neighborhood mohalla clinics without keeping any patient health details.',
    reward_currency = 'INR'
WHERE slug = 'clinic-interpreter-shift-matrix';

UPDATE challenges SET
    summary = 'Help Indian public library staff track jammed tactile keys, battery swaps, and returned parts across senior-citizen audio players.',
    reward_description = 'Library technology volunteer award',
    reward_currency = 'INR',
    reward_amount_minor = 7500000
WHERE slug = 'library-daisy-audiobook-repair-tracker';

UPDATE challenges SET
    title = 'Village Milk-Collection Cooler Defrost & Buzzer Logger Under Rs 2,000',
    summary = 'Catch late-night bulk-milk chiller failures early with a Rs 2,000 dual-sensor thermistor box that logs local CSVs and sounds a hallway buzzer at 8C.',
    problem_statement = 'Rural milk-collection centres lost entire evening tanker batches when aging chiller timers stayed stuck overnight during power fluctuations.',
    desired_outcome = 'Two-probe ESP32 logger writing hourly CSVs over local Wi-Fi plus buzzer relay alarm when above 8C for 30 minutes.',
    constraints_text = 'Uses safe isolated low-voltage probes; never touches compressor mains wiring; BIS-safe enclosure guidance and zero cloud fees.',
    reward_description = 'Co-op equipment bench grant',
    reward_currency = 'INR',
    reward_amount_minor = 12500000
WHERE slug = 'pantry-walkin-cooler-defrost-logger';

UPDATE challenges SET
    title = 'College Physics Pocket USB Oscilloscope CSV Cleaner (Under Rs 3,000 Scopes)',
    summary = 'Fix malformed UTF-8 headers and dropped sample lines from budget Rs 3,000 USB scopes so college lab batches never waste half a period debugging spreadsheets.'
WHERE slug = 'physics-usb-oscilloscope-csv-cleaner';

UPDATE challenges SET
    title = 'Shopfront Step Height, Ramp Slope & Door Clearance Registry',
    summary = 'Publish factual street-access measurements—step height in cm, ramp gradient, and entrance width—beyond vague star ratings.',
    problem_statement = 'Wheelchair and walker users rely on vague accessible tags only to encounter an 8 cm kerb step or narrow shutter door at the shop.',
    reward_description = 'Neighbourhood accessibility fellowship',
    reward_currency = 'INR',
    reward_amount_minor = 12000000
WHERE slug = 'storefront-ramp-door-clearance-registry';

UPDATE challenges SET
    title = 'E-Bus & Utility Van Depot Charger Load Balancer (ToD Tariff)',
    summary = 'Schedule 14 municipal service vans and feeder buses across six 11 kW chargers during off-peak DISCOM tariff windows without tripping the depot feeder.',
    problem_statement = 'DISCOM peak demand penalties spike when every driver plugs in simultaneously at 6 PM, even when half the feeder vehicles ran under 35 km that day.',
    reward_description = 'Clean fleet pilot stipend',
    reward_currency = 'INR',
    reward_amount_minor = 24000000
WHERE slug = 'depot-ev-van-charger-load-balancer';

UPDATE challenges SET
    title = 'Local High-Contrast PDF Table Extractor for Gram Panchayat & NGO Accounts',
    summary = 'Convert scanned multi-column vendor bills into keyboard-navigable high-contrast HTML/CSV tables locally for low-vision bookkeepers.',
    reward_description = 'Civic bookkeeping accessibility grant',
    reward_currency = 'INR',
    reward_amount_minor = 16000000
WHERE slug = 'scanned-invoice-high-contrast-table-reader';

UPDATE challenges SET
    title = 'Footpath Kerb-Ramp Slope & Tactile Paving Field Audit Companion',
    summary = 'Standardized GIGW & RPWD 2016 footpath slope and tactile-tile inspection workflow replacing paper field sheets.',
    problem_statement = 'Smart City accessibility teams needed uniform kerb measurements across ward junctions to prioritize civil repair crews.',
    reward_description = 'Urban Accessibility Award',
    reward_currency = 'INR',
    reward_amount_minor = 20000000
WHERE slug = 'curb-ramp-field-audit-companion';

UPDATE challenges SET
    title = 'PHC Vaccine Cold-Chain Excursion Logger & Nurse-Station Buzzer',
    summary = 'Low-power dual-probe vaccine ILR fridge monitor with audible nurse-station buzzer during extended rural grid outages.',
    constraints_text = 'Outage battery life >= 14 days; BOM under Rs 4,200.',
    reward_description = 'Rural Cold-Chain Grant',
    reward_currency = 'INR',
    reward_amount_minor = 32000000
WHERE slug = 'clinic-cold-chain-fridge-watchdog';

UPDATE challenges SET
    title = 'BMTC Feeder Accessible Bay Detour & Lift Outage Diff Checker',
    reward_description = 'Transit Reliability Stipend',
    reward_currency = 'INR',
    reward_amount_minor = 16000000
WHERE slug = 'gtfs-paratransit-detour-checker';

UPDATE challenges SET
    title = 'Batch .brf Page-Break & Margin Linter for Bharati Braille Embossers',
    summary = 'Detect orphaned mathematical expressions and line-wrap overflows inside Bharati/Nemeth .brf files before embossing heavy braille sheets.'
WHERE slug = 'braille-embosser-brf-linter';

UPDATE challenges SET
    title = 'Card-Calibrated Camera Reader for Village Borewell Nitrate Test Strips',
    summary = 'Remove shade and dusk white-balance guesswork when gram panchayat volunteers photograph Rs 80 colorimetric nitrate strips.',
    problem_statement = 'Field workers reading strips under tubelight vs harsh midday sun frequently misread the BIS IS 10500 (45 mg/L) nitrate threshold.',
    reward_description = 'Watershed Citizen Science Prize',
    reward_currency = 'INR',
    reward_amount_minor = 22500000
WHERE slug = 'rural-well-nitrate-strip-colorimeter';

UPDATE challenges SET
    title = 'Summer Heat-Action Cooling Shelter Seat & Transit Capacity Board'
WHERE slug = 'neighborhood-cooling-center-capacity-board';

UPDATE challenges SET
    title = 'Large-Print Bilingual (Hindi / English) PHC Medication Timing Sheet Generator'
WHERE slug = 'prescription-bottle-large-print-instructions';

UPDATE challenges SET
    title = 'Unlined Canal Seepage Loss Balance Notebook',
    summary = 'Track seasonal upstream and downstream canal flow deltas across 65 km of distributary channels to target lining repairs.',
    constraints_text = 'Transparent calculations matching CWC gauging tables.'
WHERE slug = 'irrigation-ditch-seepage-audit-notebook';

-- Catch-all for any remaining USD challenges
UPDATE challenges
SET reward_currency = 'INR',
    reward_amount_minor = reward_amount_minor * 80
WHERE UPPER(COALESCE(reward_currency, '')) = 'USD';

-- Update seeded Solutions & Impact Metrics cleanly to Indian entities and INR
UPDATE solutions SET
    title = 'Municipal Footpath Kerb-Ramp & Tactile Inspection Tool',
    outcome_summary = 'Used by six Smart City footpath inspectors across 112 ward corners during a two-month concrete repair audit, replacing manual spreadsheet re-entry.',
    validation_notes = 'Evaluated alongside municipal RPWD accessibility auditors across 112 junctions; passed axe-core and NVDA/VoiceOver checks.',
    demo_url = 'https://nammamobility.example.in/solutions/curb-audit'
WHERE slug = 'curb-ramp-field-audit-companion-solution';

UPDATE solutions SET
    title = 'Dual-Probe PHC Vaccine Fridge Outage Monitor & Alarm',
    validation_notes = 'Bench-tested inside an environmental chamber cycling 2C-38C across 14 simulated rural grid outages with NABL-calibrated reference probe.',
    demo_url = 'https://krishisheet.example.in/solutions/fridge-watchdog'
WHERE slug = 'clinic-cold-chain-fridge-watchdog-solution';

UPDATE impact_metrics SET
    metric_value = '3,450',
    unit = 'INR',
    baseline_value = '4,200 INR ceiling',
    measurement_method = 'Robu.in / Lamington Rd 50-lot BOM quote',
    evidence_url = 'https://krishisheet.example.in/evidence/bom-v2'
WHERE metric_name = 'Unit Parts Cost (50-lot)' AND UPPER(unit) = 'USD';

UPDATE solutions SET
    outcome_summary = 'Caught 98.4% of kerb-bay construction conflicts across 42 municipal road-cutting notices before morning accessible bus rollouts.',
    validation_notes = 'Validated historically against six weeks of BWSSB/road utility closure notices and depot dispatch logs.',
    lessons_learned = 'Normalizing Road/Rd, Cross, and Main variants alongside Pin/Ward tokens eliminated most missed matches.',
    demo_url = 'https://nammamobility.example.in/solutions/detour-diff'
WHERE slug = 'gtfs-paratransit-detour-checker-solution';

UPDATE solutions SET
    title = 'Offline .brf Margin & Orphan Linter for Bharati Braille',
    validation_notes = 'Confirmed by two certified Bharati Braille transcribers against production embosser test batches.',
    demo_url = 'https://vidyasetu.example.in/solutions/brf-lint'
WHERE slug = 'braille-embosser-brf-linter-solution';

UPDATE solutions SET
    outcome_summary = 'Achieved +-2.1 mg/L mean error against bench spectrophotometry across 60 village borewell water samples photographed under mixed outdoor and veranda light.',
    validation_notes = 'Cross-checked against Pune hydrology lab spectrophotometer across 60 rural borewell samples against BIS IS 10500 limits.',
    demo_url = 'https://sahyadriwater.example.in/solutions/nitrate-card'
WHERE slug = 'rural-well-nitrate-strip-colorimeter-solution';

UPDATE impact_metrics SET
    unit = 'mg/L',
    baseline_value = '+-8.5 mg/L visual estimate',
    evidence_url = 'https://sahyadriwater.example.in/evidence/nitrate-spec'
WHERE metric_name = 'Mean Nitrate Calibration Error' AND unit = 'ppm';

-- Localize seeded team names
UPDATE teams SET name = 'Kochi Relief Camp Crew' WHERE invite_code = 'SYN-CIVIC01';
UPDATE teams SET name = 'Bengaluru Shade Mapping' WHERE invite_code = 'SYN-HEAT04';
UPDATE teams SET name = 'Punjab Chiller Bench', description = 'Building a Rs 2,000 milk chiller alarm logger with zero cloud lock-in.' WHERE invite_code = 'SYN-COOL09';
UPDATE teams SET name = 'Indiranagar Field Crew' WHERE name = 'Beacon Street Field Crew';
UPDATE teams SET name = 'Punjab Cold-Chain Builders' WHERE name = 'Prairie Bench Builders';
UPDATE teams SET name = 'Chennai Mudra Co-op' WHERE name = 'Cedar Ink Co-op';
UPDATE teams SET name = 'Majestic Dispatch Group' WHERE name = 'North Pier Dispatch Group';
UPDATE teams SET name = '40-Cell Bharati Guild' WHERE name = '40-Cell Guild';
UPDATE teams SET name = 'Mula-Mutha Volunteers' WHERE name = 'Santiam Basin Volunteers';
