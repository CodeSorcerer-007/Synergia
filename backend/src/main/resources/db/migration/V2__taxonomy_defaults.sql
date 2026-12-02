-- Canonical Challenge Categories & Skill Taxonomy (Safe in all environments)

INSERT INTO challenge_categories (id, slug, name, description, display_order) VALUES
  ('10000000-0000-0000-0000-000000000001', 'software-systems', 'Software & Civic Systems', 'Open-source tools, APIs, workflows, and digital public infrastructure.', 1),
  ('10000000-0000-0000-0000-000000000002', 'sustainability', 'Climate & Sustainability', 'Energy efficiency, circular supply chains, water monitoring, and emissions tracking.', 2),
  ('10000000-0000-0000-0000-000000000003', 'accessibility', 'Accessibility & Inclusion', 'Assistive interfaces, screen-reader workflows, multilingual tools, and barrier removal.', 3),
  ('10000000-0000-0000-0000-000000000004', 'education', 'Education & Open Learning', 'Curriculum platforms, interactive labs, assessment tools, and learning access.', 4),
  ('10000000-0000-0000-0000-000000000005', 'public-services', 'Public Services & Health', 'Civic response, emergency coordination, community clinics, and municipal transparency.', 5),
  ('10000000-0000-0000-0000-000000000006', 'hardware-iot', 'Hardware & Field IoT', 'Low-power sensors, resilient edge telemetry, diagnostics, and open hardware.', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO skills (id, slug, name, category) VALUES
  ('20000000-0000-0000-0000-000000000001', 'java', 'Java', 'Backend'),
  ('20000000-0000-0000-0000-000000000002', 'spring-boot', 'Spring Boot', 'Backend'),
  ('20000000-0000-0000-0000-000000000003', 'postgresql', 'PostgreSQL', 'Data'),
  ('20000000-0000-0000-0000-000000000004', 'react', 'React', 'Frontend'),
  ('20000000-0000-0000-0000-000000000005', 'javascript', 'JavaScript', 'Frontend'),
  ('20000000-0000-0000-0000-000000000006', 'accessibility-wcag', 'Accessibility (WCAG)', 'Design & UX'),
  ('20000000-0000-0000-0000-000000000007', 'ux-research', 'UX Research', 'Design & UX'),
  ('20000000-0000-0000-0000-000000000008', 'product-design', 'Product Design', 'Design & UX'),
  ('20000000-0000-0000-0000-000000000009', 'data-analysis', 'Data Analysis', 'Data'),
  ('20000000-0000-0000-0000-000000000010', 'python', 'Python', 'Data'),
  ('20000000-0000-0000-0000-000000000011', 'embedded-iot', 'Embedded & IoT', 'Hardware'),
  ('20000000-0000-0000-0000-000000000012', 'pcb-hardware', 'PCB & Sensors', 'Hardware'),
  ('20000000-0000-0000-0000-000000000013', 'docker-devops', 'Docker & DevOps', 'Infrastructure'),
  ('20000000-0000-0000-0000-000000000014', 'security-appsec', 'Application Security', 'Security'),
  ('20000000-0000-0000-0000-000000000015', 'technical-writing', 'Technical Writing', 'Documentation'),
  ('20000000-0000-0000-0000-000000000016', 'domain-research', 'Field & Domain Research', 'Research')
ON CONFLICT (slug) DO NOTHING;
