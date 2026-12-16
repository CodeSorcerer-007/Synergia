-- Polish Indian catalog slugs, remove non-resolving .example.* showcase links,
-- align contribution records and workspace copy, and standardize currency/metric typography.

-- 1. Align seeded usernames & strip non-resolving demo portfolio links
UPDATE user_profiles SET username = 'meera-nair' WHERE username = 'rachel-morales' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'meera-nair');
UPDATE user_profiles SET username = 'rajeshwar-kulkarni' WHERE username = 'kenji-takahashi' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'rajeshwar-kulkarni');
UPDATE user_profiles SET username = 'karthik-hegde' WHERE username = 'owen-gallagher' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'karthik-hegde');
UPDATE user_profiles SET username = 'farhana-siddiqui' WHERE username = 'hannah-almansoor' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'farhana-siddiqui');
UPDATE user_profiles SET username = 'harpreet-gill' WHERE username = 'benny-kowalski' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'harpreet-gill');
UPDATE user_profiles SET username = 'ananya-chatterjee' WHERE username = 'sofia-alvarez' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'ananya-chatterjee');
UPDATE user_profiles SET username = 'vikramaditya-joshi' WHERE username = 'liam-gallagher' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'vikramaditya-joshi');
UPDATE user_profiles SET username = 'nandini-iyer' WHERE username = 'hana-sato' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'nandini-iyer');
UPDATE user_profiles SET username = 'siddharth-menon' WHERE username = 'noah-boateng' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'siddharth-menon');
UPDATE user_profiles SET username = 'prerna-joshi' WHERE username = 'clara-beaumont' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'prerna-joshi');
UPDATE user_profiles SET username = 'imran-qureshi' WHERE username = 'tomasz-zielinski' AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE username = 'imran-qureshi');

UPDATE user_profiles
SET portfolio_links = '[]'::jsonb
WHERE portfolio_links::text LIKE '%example.in%'
   OR portfolio_links::text LIKE '%example.org%'
   OR portfolio_links::text LIKE '%notes.invalid%'
   OR portfolio_links::text LIKE '%-demo%';

-- 2. Align organization slugs, description & remove dead placeholder websites
UPDATE organizations
SET slug = 'kerala-flood-relief-cell',
    description = 'Kerala district civic & disaster preparedness office coordinating monsoon relief camps in schools, coastal setback clearances, and NGO supply depots.',
    website = NULL
WHERE slug = 'metro-king-housing'
  AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'kerala-flood-relief-cell');

UPDATE organizations SET slug = 'sahyadri-watershed-trust', website = NULL
WHERE slug = 'willamette-water' AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'sahyadri-watershed-trust');

UPDATE organizations SET slug = 'vidyasetu-school-collective', website = NULL
WHERE slug = 'cedar-valley-coop' AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'vidyasetu-school-collective');

UPDATE organizations SET slug = 'namma-transit-mobility-lab', website = NULL
WHERE slug = 'eastport-transit' AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'namma-transit-mobility-lab');

UPDATE organizations SET slug = 'arogyaseva-mohalla-clinics', website = NULL
WHERE slug = 'southside-clinics' AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'arogyaseva-mohalla-clinics');

UPDATE organizations SET slug = 'krishisheet-cold-chain-coop', website = NULL
WHERE slug = 'prairie-cold-coop' AND NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'krishisheet-cold-chain-coop');

UPDATE organizations
SET website = NULL
WHERE website LIKE '%example.in%' OR website LIKE '%example.org%';

-- 3. Align legacy US challenge & solution slugs + fix missing V4 updates + typography
UPDATE challenges SET slug = 'monsoon-relief-shelter-intake-roster'
WHERE slug = 'offline-first-shelter-intake-ledger' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'monsoon-relief-shelter-intake-roster');

UPDATE challenges
SET slug = 'coastal-building-plan-sla-analyzer',
    title = 'Coastal & Flood-Zone Building Plan Approval & SLA Bottleneck Analyzer',
    summary = 'Pinpoint which flood-setback, drainage, and fire-NOC checklists send single-window residential building permits into three-month resubmission loops.',
    problem_statement = 'Coastal homeowners submitting single-window municipal building plans get bounced between CRZ setback, drainage, and fire cells without clear consolidated correction codes, delaying approvals past 75 days.'
WHERE slug = 'adu-permit-bottleneck-diagnostics' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'coastal-building-plan-sla-analyzer');

UPDATE challenges
SET slug = 'village-milk-cooler-defrost-logger',
    title = 'Village Milk-Collection Cooler Defrost & Buzzer Logger Under ₹2,000',
    summary = 'Catch late-night bulk-milk chiller failures early with a ₹2,000 dual-sensor thermistor box that logs local CSVs and sounds a hallway buzzer at 8°C.',
    desired_outcome = 'Two-probe ESP32 logger writing hourly CSVs over local Wi-Fi plus buzzer relay alarm when above 8°C for 30 minutes.'
WHERE slug = 'pantry-walkin-cooler-defrost-logger' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'village-milk-cooler-defrost-logger');

UPDATE challenges
SET slug = 'ward-nala-photo-exif-stripper',
    title = 'Ward Nala & Storm-Drain Maintenance Photo EXIF Stripper',
    summary = 'Let ward crews log clogged culvert grates with a browser upload tool that strips camera metadata while preserving drain ID and inspection pin.',
    problem_statement = 'Watershed volunteers send compressed messaging screenshots without drain numbers, or raw camera uploads containing home GPS headers.',
    desired_outcome = 'Mobile-friendly upload screen stripping private EXIF camera tags client/server side and attaching clean GeoJSON inspection notes.'
WHERE slug = 'detention-pond-exif-stripped-photo-reporter' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'ward-nala-photo-exif-stripper');

UPDATE challenges
SET title = 'LoRaWAN IN865 Storm-Drain Silt & Turbidity Probe Under ₹4,500/Node',
    problem_statement = 'Imported continuous turbidity probes cost ₹1,10,000 apiece and choke on agricultural runoff within a week. Rural watershed trusts need a low-cost submerged optical pair on IN865 LoRaWAN that village operators can wipe clean with a brush.',
    constraints_text = 'BOM must stay under ₹4,500 at 50-unit batches on Robu/Indian parts lists; IN865 (865-867 MHz) ISM band; deep sleep under 120 µA; IP65 connector housing.'
WHERE slug = 'lorawan-storm-drain-silt-probe';

UPDATE challenges
SET problem_statement = 'Civic horticultural drives plant avenue trees in uniform stretches instead of prioritizing exposed concrete bus bays where commuters wait 20 minutes in 42°C summer afternoons.'
WHERE slug = 'bus-stop-shade-heat-exposure-map';

UPDATE challenges
SET title = 'College Physics Pocket USB Oscilloscope CSV Cleaner (Under ₹3,000 Scopes)',
    summary = 'Fix malformed UTF-8 headers and dropped sample lines from budget ₹3,000 USB scopes so college lab batches never waste half a period debugging spreadsheets.'
WHERE slug = 'physics-usb-oscilloscope-csv-cleaner';

UPDATE challenges SET slug = 'kerb-ramp-field-audit-companion'
WHERE slug = 'curb-ramp-field-audit-companion' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'kerb-ramp-field-audit-companion');

UPDATE challenges
SET problem_statement = 'Rural PHCs lacked multi-day battery backup logging when overnight grid outages warmed vaccine compartments past 8°C.',
    constraints_text = 'Outage battery life ≥ 14 days; BOM under ₹4,200.'
WHERE slug = 'clinic-cold-chain-fridge-watchdog';

UPDATE challenges SET slug = 'bmtc-feeder-detour-checker'
WHERE slug = 'gtfs-paratransit-detour-checker' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'bmtc-feeder-detour-checker');

UPDATE challenges
SET slug = 'village-borewell-nitrate-strip-reader',
    summary = 'Remove shade and dusk white-balance guesswork when gram panchayat volunteers photograph ₹80 colorimetric nitrate strips.'
WHERE slug = 'rural-well-nitrate-strip-colorimeter' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'village-borewell-nitrate-strip-reader');

UPDATE challenges SET slug = 'canal-seepage-loss-balance-notebook'
WHERE slug = 'irrigation-ditch-seepage-audit-notebook' AND NOT EXISTS (SELECT 1 FROM challenges WHERE slug = 'canal-seepage-loss-balance-notebook');

-- Replace boilerplate background_context with authentic field context
UPDATE challenges SET background_context = NULL
WHERE background_context = 'Published with explicit rubric weights, technical constraints, and verification goals before team onboarding.';

UPDATE challenges SET background_context = 'District school relief camps typically operate on shared 10-inch Android tablets rotated across 8-hour volunteer shifts during monsoon outages.'
WHERE slug = 'monsoon-relief-shelter-intake-roster' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Check-dam silt builds rapidly during first monsoon runoff; village water committees inspect upstream chambers weekly using hand tools.'
WHERE slug = 'lorawan-storm-drain-silt-probe' AND background_context IS NULL;
UPDATE challenges SET background_context = 'NCERT Class 11-12 Chemistry assessments commonly rely on raster images of reaction mechanisms that screen readers cannot traverse element by element.'
WHERE slug = 'keyboard-chemistry-diagram-navigator' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Ward transit audits combine municipal tree-canopy inventories with peak afternoon commuter waiting times along exposed arterial bus corridors.'
WHERE slug = 'bus-stop-shade-heat-exposure-map' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Single-window municipal permit desks across coastal districts juggle CRZ setbacks, storm-drainage NOCs, and fire-safety clearances on shared tracking sheets.'
WHERE slug = 'coastal-building-plan-sla-analyzer' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Evening ITI cohorts rotate between English and regional-language shop bays where floor Wi-Fi is unavailable.'
WHERE slug = 'bilingual-trade-shop-signoff-sheets' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Neighborhood mohalla clinics rely on part-time language volunteers across morning and evening OPD blocks without centralized HR software.'
WHERE slug = 'clinic-interpreter-shift-matrix' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Public talking-book lending benches circulate tactile MP3 and DAISY players across elderly patrons with limited spare-parts tracking.'
WHERE slug = 'library-daisy-audiobook-repair-tracker' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Primary dairy co-op collection centres experience frequent rural voltage dips and unattended overnight compressor trips.'
WHERE slug = 'village-milk-cooler-defrost-logger' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Pre-monsoon drain cleanups involve field volunteers photographing choked culverts on personal smartphones.'
WHERE slug = 'ward-nala-photo-exif-stripper' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Undergraduate teaching labs often run 15-20 low-cost USB scopes on shared offline lab PCs with inconsistent CSV encodings.'
WHERE slug = 'physics-usb-oscilloscope-csv-cleaner' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Commuters using wheelchairs or walkers frequently lack exact centimetre step and entrance-width data before visiting neighborhood shops.'
WHERE slug = 'storefront-ramp-door-clearance-registry' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Municipal feeder depots face steep DISCOM Time-of-Day peak surcharges when utility vans plug in simultaneously at shift handover.'
WHERE slug = 'depot-ev-van-charger-load-balancer' AND background_context IS NULL;
UPDATE challenges SET background_context = 'Gram panchayat and small NGO treasurers frequently receive thermal or flatbed-scanned vendor bills containing sensitive bank and tax identifiers.'
WHERE slug = 'scanned-invoice-high-contrast-table-reader' AND background_context IS NULL;

-- 4. Align solution slugs, strip dead demo/evidence URLs, fix ± / °C / baseline typography
UPDATE solutions SET slug = 'kerb-ramp-field-audit-companion-solution'
WHERE slug = 'curb-ramp-field-audit-companion-solution' AND NOT EXISTS (SELECT 1 FROM solutions WHERE slug = 'kerb-ramp-field-audit-companion-solution');

UPDATE solutions SET slug = 'bmtc-feeder-detour-checker-solution'
WHERE slug = 'gtfs-paratransit-detour-checker-solution' AND NOT EXISTS (SELECT 1 FROM solutions WHERE slug = 'bmtc-feeder-detour-checker-solution');

UPDATE solutions SET slug = 'village-borewell-nitrate-strip-reader-solution'
WHERE slug = 'rural-well-nitrate-strip-colorimeter-solution' AND NOT EXISTS (SELECT 1 FROM solutions WHERE slug = 'village-borewell-nitrate-strip-reader-solution');

UPDATE solutions
SET validation_notes = 'Bench-tested inside an environmental chamber cycling 2°C–38°C across 14 simulated rural grid outages with NABL-calibrated reference probe.'
WHERE slug = 'clinic-cold-chain-fridge-watchdog-solution';

UPDATE solutions
SET outcome_summary = 'Achieved ±2.1 mg/L mean error against bench spectrophotometry across 60 village borewell water samples photographed under mixed outdoor and veranda light.'
WHERE slug = 'village-borewell-nitrate-strip-reader-solution';

UPDATE solutions
SET demo_url = NULL
WHERE demo_url LIKE '%example.in%' OR demo_url LIKE '%example.org%';

UPDATE impact_metrics
SET baseline_value = '18 junctions/week'
WHERE metric_name = 'Intersections Audited' AND baseline_value = '18/week baseline';

UPDATE impact_metrics
SET measurement_method = 'Continuous chamber draw log at 25°C'
WHERE metric_name = 'Blackout Battery Autonomy';

UPDATE impact_metrics
SET metric_value = '₹3,450',
    unit = 'per unit',
    baseline_value = '₹4,200 ceiling'
WHERE metric_name = 'Unit Parts Cost (50-lot)';

UPDATE impact_metrics
SET baseline_value = '±8.5 mg/L visual estimate'
WHERE metric_name = 'Mean Nitrate Calibration Error';

UPDATE impact_metrics
SET evidence_url = NULL
WHERE evidence_url LIKE '%example.in%' OR evidence_url LIKE '%example.org%';

-- 5. Sync contribution_records titles & clear legacy .example.* links
UPDATE contribution_records
SET title = 'Municipal Footpath Kerb-Ramp & Tactile Inspection Tool'
WHERE title IN ('Curb Ramp & Tactile Field Audit Companion', 'Municipal Footpath Kerb-Ramp & Tactile Inspection Tool');

UPDATE contribution_records
SET title = 'Dual-Probe PHC Vaccine Fridge Outage Monitor & Alarm'
WHERE title IN ('Dual-Probe Vaccine Fridge Outage Monitor & Alarm', 'Dual-Probe PHC Vaccine Fridge Outage Monitor & Alarm');

UPDATE contribution_records
SET title = 'Offline .brf Margin & Orphan Linter for Bharati Braille'
WHERE title = 'Offline .brf Margin & Orphan Linter';

UPDATE contribution_records
SET evidence_url = NULL
WHERE evidence_url LIKE '%example.in%' OR evidence_url LIKE '%example.org%';

-- 6. Clean workspace research/submission/task/comment demo URLs & °C / ₹ symbols
UPDATE research_items SET url = NULL WHERE url LIKE '%example.in%' OR url LIKE '%example.org%';
UPDATE submissions SET demo_url = NULL WHERE demo_url LIKE '%example.in%' OR demo_url LIKE '%example.org%';
UPDATE submissions SET repo_url = NULL WHERE repo_url LIKE '%-demo/%';
UPDATE submission_items SET external_url = NULL WHERE external_url LIKE '%example.in%' OR external_url LIKE '%example.org%' OR external_url LIKE '%-demo/%';
UPDATE teams SET description = 'Building a ₹2,000 milk chiller alarm logger with zero cloud lock-in.' WHERE invite_code = 'SYN-COOL09';
UPDATE milestones SET description = 'Cross-check shade scores against May 40°C+ transit boarding stops.' WHERE title = 'GTFS & Ward Tree Census Validation';
UPDATE tasks SET description = 'Verified normal defrost cycle hits 9°C for ~18 minutes twice daily.' WHERE title = 'Add 30-minute defrost hysteresis window before buzzer trigger';
UPDATE task_comments SET content = 'Bench capture from Chiller #2 shows normal defrost peaks at 9.2°C for 17 minutes, so 30-minute threshold eliminates nuisance alarms.' WHERE content LIKE 'Bench capture from Chiller #2%';
UPDATE notifications SET title = 'Clarification requested on Coastal Building Plan SLA Analyzer' WHERE title = 'Clarification requested on Building Plan SLA Analyzer';
