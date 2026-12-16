package com.synergia.platform.common.config;

import com.synergia.platform.application.domain.ApplicationEvent;
import com.synergia.platform.application.domain.ChallengeApplication;
import com.synergia.platform.application.repository.ApplicationEventRepository;
import com.synergia.platform.application.repository.ChallengeApplicationRepository;
import com.synergia.platform.challenge.domain.Challenge;
import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.domain.ChallengeRequiredSkill;
import com.synergia.platform.challenge.domain.ChallengeTag;
import com.synergia.platform.challenge.domain.EvaluationCriterion;
import com.synergia.platform.challenge.repository.ChallengeCategoryRepository;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.challenge.repository.ChallengeRequiredSkillRepository;
import com.synergia.platform.challenge.repository.ChallengeTagRepository;
import com.synergia.platform.challenge.repository.EvaluationCriterionRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.contribution.domain.ContributionRecord;
import com.synergia.platform.contribution.repository.ContributionRecordRepository;
import com.synergia.platform.decision.domain.DecisionRecord;
import com.synergia.platform.decision.repository.DecisionRecordRepository;
import com.synergia.platform.discussion.domain.TaskComment;
import com.synergia.platform.discussion.repository.TaskCommentRepository;
import com.synergia.platform.evaluation.domain.Evaluation;
import com.synergia.platform.evaluation.domain.EvaluationScore;
import com.synergia.platform.evaluation.domain.EvaluatorAssignment;
import com.synergia.platform.evaluation.repository.EvaluationRepository;
import com.synergia.platform.evaluation.repository.EvaluationScoreRepository;
import com.synergia.platform.evaluation.repository.EvaluatorAssignmentRepository;
import com.synergia.platform.impact.domain.ImpactMetric;
import com.synergia.platform.impact.domain.Solution;
import com.synergia.platform.impact.repository.ImpactMetricRepository;
import com.synergia.platform.impact.repository.SolutionRepository;
import com.synergia.platform.milestone.domain.Milestone;
import com.synergia.platform.milestone.repository.MilestoneRepository;
import com.synergia.platform.moderation.domain.Report;
import com.synergia.platform.moderation.repository.ReportRepository;
import com.synergia.platform.notification.domain.Notification;
import com.synergia.platform.notification.repository.NotificationRepository;
import com.synergia.platform.organization.domain.Organization;
import com.synergia.platform.organization.domain.OrganizationMember;
import com.synergia.platform.organization.repository.OrganizationMemberRepository;
import com.synergia.platform.organization.repository.OrganizationRepository;
import com.synergia.platform.research.domain.ResearchItem;
import com.synergia.platform.research.repository.ResearchItemRepository;
import com.synergia.platform.submission.domain.Submission;
import com.synergia.platform.submission.domain.SubmissionItem;
import com.synergia.platform.submission.repository.SubmissionItemRepository;
import com.synergia.platform.submission.repository.SubmissionRepository;
import com.synergia.platform.task.domain.Task;
import com.synergia.platform.task.repository.TaskRepository;
import com.synergia.platform.team.domain.Team;
import com.synergia.platform.team.domain.TeamMember;
import com.synergia.platform.team.repository.TeamMemberRepository;
import com.synergia.platform.team.repository.TeamRepository;
import com.synergia.platform.user.domain.Skill;
import com.synergia.platform.user.domain.User;
import com.synergia.platform.user.domain.UserInterest;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.domain.UserProfile.PortfolioLink;
import com.synergia.platform.user.domain.UserSkill;
import com.synergia.platform.user.repository.SkillRepository;
import com.synergia.platform.user.repository.UserInterestRepository;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.user.repository.UserRepository;
import com.synergia.platform.user.repository.UserSkillRepository;
import com.synergia.platform.workspace.domain.Workspace;
import com.synergia.platform.workspace.repository.WorkspaceRepository;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlatformCatalogSeedSupport {

    private static final Logger log = LoggerFactory.getLogger(PlatformCatalogSeedSupport.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Map<String, String> FIELD_CONTEXT_BY_SLUG = Map.ofEntries(
        Map.entry(
            "monsoon-relief-shelter-intake-roster",
            "District school relief camps typically operate on shared 10-inch Android tablets rotated across 8-hour volunteer shifts during monsoon outages."
        ),
        Map.entry(
            "lorawan-storm-drain-silt-probe",
            "Check-dam silt builds rapidly during first monsoon runoff; village water committees inspect upstream chambers weekly using hand tools."
        ),
        Map.entry(
            "keyboard-chemistry-diagram-navigator",
            "NCERT Class 11-12 Chemistry assessments commonly rely on raster images of reaction mechanisms that screen readers cannot traverse element by element."
        ),
        Map.entry(
            "bus-stop-shade-heat-exposure-map",
            "Ward transit audits combine municipal tree-canopy inventories with peak afternoon commuter waiting times along exposed arterial bus corridors."
        ),
        Map.entry(
            "coastal-building-plan-sla-analyzer",
            "Single-window municipal permit desks across coastal districts juggle CRZ setbacks, storm-drainage NOCs, and fire-safety clearances on shared tracking sheets."
        ),
        Map.entry(
            "bilingual-trade-shop-signoff-sheets",
            "Evening ITI cohorts rotate between English and regional-language shop bays where floor Wi-Fi is unavailable."
        ),
        Map.entry(
            "clinic-interpreter-shift-matrix",
            "Neighborhood mohalla clinics rely on part-time language volunteers across morning and evening OPD blocks without centralized HR software."
        ),
        Map.entry(
            "library-daisy-audiobook-repair-tracker",
            "Public talking-book lending benches circulate tactile MP3 and DAISY players across elderly patrons with limited spare-parts tracking."
        ),
        Map.entry(
            "village-milk-cooler-defrost-logger",
            "Primary dairy co-op collection centres experience frequent rural voltage dips and unattended overnight compressor trips."
        ),
        Map.entry(
            "ward-nala-photo-exif-stripper",
            "Pre-monsoon drain cleanups involve field volunteers photographing choked culverts on personal smartphones."
        ),
        Map.entry(
            "physics-usb-oscilloscope-csv-cleaner",
            "Undergraduate teaching labs often run 15-20 low-cost USB scopes on shared offline lab PCs with inconsistent CSV encodings."
        ),
        Map.entry(
            "storefront-ramp-door-clearance-registry",
            "Commuters using wheelchairs or walkers frequently lack exact centimetre step and entrance-width data before visiting neighborhood shops."
        ),
        Map.entry(
            "depot-ev-van-charger-load-balancer",
            "Municipal feeder depots face steep DISCOM Time-of-Day peak surcharges when utility vans plug in simultaneously at shift handover."
        ),
        Map.entry(
            "scanned-invoice-high-contrast-table-reader",
            "Gram panchayat and small NGO treasurers frequently receive thermal or flatbed-scanned vendor bills containing sensitive bank and tax identifiers."
        )
    );

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;
    private final UserInterestRepository userInterestRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository orgMemberRepository;
    private final ChallengeCategoryRepository categoryRepository;
    private final ChallengeRepository challengeRepository;
    private final ChallengeTagRepository tagRepository;
    private final ChallengeRequiredSkillRepository reqSkillRepository;
    private final EvaluationCriterionRepository criterionRepository;
    private final ChallengeApplicationRepository applicationRepository;
    private final ApplicationEventRepository appEventRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final WorkspaceRepository workspaceRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final ResearchItemRepository researchRepository;
    private final DecisionRecordRepository decisionRepository;
    private final SubmissionRepository submissionRepository;
    private final SubmissionItemRepository submissionItemRepository;
    private final EvaluatorAssignmentRepository assignmentRepository;
    private final EvaluationRepository evaluationRepository;
    private final EvaluationScoreRepository scoreRepository;
    private final SolutionRepository solutionRepository;
    private final ImpactMetricRepository impactMetricRepository;
    private final ContributionRecordRepository contributionRepository;
    private final NotificationRepository notificationRepository;
    private final ReportRepository reportRepository;
    private final AuditService auditService;
    private final PasswordEncoder passwordEncoder;

    public PlatformCatalogSeedSupport(
        UserRepository userRepository,
        UserProfileRepository profileRepository,
        SkillRepository skillRepository,
        UserSkillRepository userSkillRepository,
        UserInterestRepository userInterestRepository,
        OrganizationRepository organizationRepository,
        OrganizationMemberRepository orgMemberRepository,
        ChallengeCategoryRepository categoryRepository,
        ChallengeRepository challengeRepository,
        ChallengeTagRepository tagRepository,
        ChallengeRequiredSkillRepository reqSkillRepository,
        EvaluationCriterionRepository criterionRepository,
        ChallengeApplicationRepository applicationRepository,
        ApplicationEventRepository appEventRepository,
        TeamRepository teamRepository,
        TeamMemberRepository teamMemberRepository,
        WorkspaceRepository workspaceRepository,
        MilestoneRepository milestoneRepository,
        TaskRepository taskRepository,
        TaskCommentRepository commentRepository,
        ResearchItemRepository researchRepository,
        DecisionRecordRepository decisionRepository,
        SubmissionRepository submissionRepository,
        SubmissionItemRepository submissionItemRepository,
        EvaluatorAssignmentRepository assignmentRepository,
        EvaluationRepository evaluationRepository,
        EvaluationScoreRepository scoreRepository,
        SolutionRepository solutionRepository,
        ImpactMetricRepository impactMetricRepository,
        ContributionRecordRepository contributionRepository,
        NotificationRepository notificationRepository,
        ReportRepository reportRepository,
        AuditService auditService,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.skillRepository = skillRepository;
        this.userSkillRepository = userSkillRepository;
        this.userInterestRepository = userInterestRepository;
        this.organizationRepository = organizationRepository;
        this.orgMemberRepository = orgMemberRepository;
        this.categoryRepository = categoryRepository;
        this.challengeRepository = challengeRepository;
        this.tagRepository = tagRepository;
        this.reqSkillRepository = reqSkillRepository;
        this.criterionRepository = criterionRepository;
        this.applicationRepository = applicationRepository;
        this.appEventRepository = appEventRepository;
        this.teamRepository = teamRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.workspaceRepository = workspaceRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.researchRepository = researchRepository;
        this.decisionRepository = decisionRepository;
        this.submissionRepository = submissionRepository;
        this.submissionItemRepository = submissionItemRepository;
        this.assignmentRepository = assignmentRepository;
        this.evaluationRepository = evaluationRepository;
        this.scoreRepository = scoreRepository;
        this.solutionRepository = solutionRepository;
        this.impactMetricRepository = impactMetricRepository;
        this.contributionRepository = contributionRepository;
        this.notificationRepository = notificationRepository;
        this.reportRepository = reportRepository;
        this.auditService = auditService;
        this.passwordEncoder = passwordEncoder;
    }

    private record SkillSeed(Skill skill, String proficiency, int years, String note) {}

    private record MetricSeed(String name, String value, String unit, String baseline, String method, String evidenceUrl, String status) {}

    @Transactional
    public boolean seedCatalog(boolean interactiveDevMode, String devPassword) {
        if (organizationRepository.count() > 0 || challengeRepository.count() > 0) {
            return false;
        }
        if (interactiveDevMode && userRepository.count() > 0) {
            return false;
        }

        String hash = interactiveDevMode
            ? passwordEncoder.encode(devPassword)
            : generateUnloginableShowcaseHash();

        Map<String, Skill> skills = skillRepository.findAll().stream()
            .collect(java.util.stream.Collectors.toMap(s -> s.getSlug(), s -> s));
        Map<String, ChallengeCategory> cats = categoryRepository.findAll().stream()
            .collect(java.util.stream.Collectors.toMap(c -> c.getSlug(), c -> c));

        // 1. Seed Accounts & Human-Looking Profiles
        User admin = null;
        if (interactiveDevMode) {
            admin = saveUser(
                "admin@synergia.local", "PLATFORM_ADMIN", "platform-admin", "Kavita Deshpande",
                "Platform operations and security oversight lead",
                "Managed urban local body e-Governance migrations in Karnataka before stepping into governance review.",
                "Bengaluru, KA", "Asia/Kolkata", null, null,
                "AVAILABLE", 20, "PRINCIPAL", hash,
                List.of("Architecture", "Security"), List.of("software-systems", "public-services"),
                List.of(
                    new SkillSeed(skills.get("java"), "EXPERT", 9, "Maintained municipal service backends"),
                    new SkillSeed(skills.get("postgresql"), "EXPERT", 8, "PostgreSQL HA & index tuning"),
                    new SkillSeed(skills.get("security-appsec"), "ADVANCED", 6, "OWASP audit lead")
                )
            );
            saveUser(
                "mod@synergia.local", "MODERATOR", "trust-reviewer", "Rohan Kulkarni",
                "Community standards and brief clarity reviewer",
                "Former civic procurement reviewer checking challenge rubrics, DPDP data clauses, and safety reports.",
                "Pune, MH", "Asia/Kolkata", null, null,
                "AVAILABLE", 25, "SENIOR", hash,
                List.of("Review", "Research"), List.of("accessibility", "public-services"),
                List.of(
                    new SkillSeed(skills.get("accessibility-wcag"), "ADVANCED", 5, "GIGW / WCAG portal audits"),
                    new SkillSeed(skills.get("ux-research"), "ADVANCED", 6, "Relief desk field studies"),
                    new SkillSeed(skills.get("technical-writing"), "EXPERT", 7, "Plain-language civic briefs")
                )
            );
        }

        User orgLeadHousing = saveUser(
            emailFor(interactiveDevMode, "civic@synergia.local", "relief-ops"), "USER",
            "meera-nair", "Meera Nair",
            "Disaster preparedness coordinator for coastal flood relief camps",
            "Twelve years coordinating monsoon school shelter camps, relief ration stock, and volunteer intake desks.",
            "Kochi, KL", "Asia/Kolkata", null, null,
            "AVAILABLE", 15, "SENIOR", hash,
            List.of("Product Lead", "Evaluator"), List.of("software-systems", "public-services"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 6, "Designed camp shift intake SOPs"),
                new SkillSeed(skills.get("postgresql"), "INTERMEDIATE", 4, "Relief camp capacity exports"),
                new SkillSeed(skills.get("accessibility-wcag"), "ADVANCED", 5, "Tablet operator contrast rules")
            )
        );

        User orgLeadWater = saveUser(
            emailFor(interactiveDevMode, "verdant@synergia.local", "water-ops"), "USER",
            "rajeshwar-kulkarni", "Dr. Rajeshwar Kulkarni",
            "Field hydrology engineer for rain-fed check-dam gauging stations",
            "Maintains 28 nala silt and water-level loggers across Sahyadri watersheds and trains panchayat monitors.",
            "Pune, MH", "Asia/Kolkata", null, null,
            "AVAILABLE", 20, "PRINCIPAL", hash,
            List.of("Hardware Lead", "Evaluator"), List.of("sustainability", "hardware-iot"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "EXPERT", 10, "IN865 LoRaWAN & piezometer nodes"),
                new SkillSeed(skills.get("pcb-hardware"), "ADVANCED", 7, "KiCad sensor carriers"),
                new SkillSeed(skills.get("python"), "ADVANCED", 6, "Calibration drift scripts")
            )
        );

        User orgLeadEdu = saveUser(
            emailFor(interactiveDevMode, "edu@synergia.local", "school-coop"), "USER",
            "deepa-subramanian", "Dr. Deepa Subramanian",
            "Assistive technology coordinator for VidyaSetu schools",
            "Helps Class 11-12 teachers turn static NCERT science diagrams into tactile and keyboard-navigable study aids.",
            "Chennai, TN", "Asia/Kolkata", null, null,
            "LIMITED", 10, "PRINCIPAL", hash,
            List.of("Curriculum Lead", "Mentor"), List.of("education", "accessibility"),
            List.of(
                new SkillSeed(skills.get("ux-research"), "EXPERT", 8, "Student screen-reader usability sessions"),
                new SkillSeed(skills.get("accessibility-wcag"), "EXPERT", 9, "GIGW / WCAG 2.2 school accessibility"),
                new SkillSeed(skills.get("technical-writing"), "ADVANCED", 8, "Bilingual ITI workshop guides")
            )
        );

        User orgLeadTransit = saveUser(
            emailFor(interactiveDevMode, "transit@synergia.local", "transit-ops"), "USER",
            "karthik-hegde", "Karthik Hegde",
            "City bus feeder infrastructure and depot schedule planner",
            "Works on accessible kerb-height bus bays, shaded stop shelters, and e-bus charger scheduling.",
            "Bengaluru, KA", "Asia/Kolkata", null, null,
            "AVAILABLE", 16, "SENIOR", hash,
            List.of("Planner", "Evaluator"), List.of("sustainability", "accessibility"),
            List.of(
                new SkillSeed(skills.get("data-analysis"), "ADVANCED", 6, "BMTC feeder & GTFS detour audits"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 5, "PostGIS ward joins"),
                new SkillSeed(skills.get("python"), "INTERMEDIATE", 4, "Route headways ETL")
            )
        );

        User orgLeadClinic = saveUser(
            emailFor(interactiveDevMode, "clinic@synergia.local", "clinic-ops"), "USER",
            "farhana-siddiqui", "Dr. Farhana Siddiqui",
            "Primary health centre coordinator managing ASHA and interpreter schedules",
            "Runs mohalla clinic shift rosters and heat-relief triage improvements without storing patient charts.",
            "Lucknow, UP", "Asia/Kolkata", null, null,
            "LIMITED", 12, "INTERMEDIATE", hash,
            List.of("Operations", "UX Research"), List.of("accessibility", "public-services", "education"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 5, "Clinic intake signage"),
                new SkillSeed(skills.get("ux-research"), "ADVANCED", 5, "OPD waiting-area studies"),
                new SkillSeed(skills.get("technical-writing"), "INTERMEDIATE", 4, "Volunteer handbooks")
            )
        );

        User orgLeadCold = saveUser(
            emailFor(interactiveDevMode, "cold@synergia.local", "cold-ops"), "USER",
            "harpreet-gill", "Harpreet Singh Gill",
            "Farmer producer co-op cold-room and dairy chiller maintenance lead",
            "Keeps solar walk-in milk chillers and mandi cold storage monitors running across rural Punjab.",
            "Ludhiana, PB", "Asia/Kolkata", null, null,
            "AVAILABLE", 14, "SENIOR", hash,
            List.of("Hardware", "Maintainer"), List.of("hardware-iot", "sustainability"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "ADVANCED", 6, "ESP32 & DS18B20 thermistor rigs"),
                new SkillSeed(skills.get("pcb-hardware"), "INTERMEDIATE", 4, "DIN-rail relay boards"),
                new SkillSeed(skills.get("docker-devops"), "INTERMEDIATE", 3, "Local Grafana log collectors")
            )
        );

        // 8 Indian Builders (including primary interactive demo leads Maya & Arjun)
        User b1 = saveUser(
            emailFor(interactiveDevMode, "maya@synergia.local", "builder-maya"), "USER",
            "maya-krishnan", "Maya Krishnan",
            "Backend & offline-sync developer working with civic nonprofits",
            "Eight years building Java/Spring APIs and PostgreSQL tools for block-level intake desks on flaky mobile networks.",
            "Bengaluru, KA", "Asia/Kolkata", null, null,
            "AVAILABLE", 24, "SENIOR", hash,
            List.of("Team Lead", "Backend Engineer"), List.of("software-systems", "public-services", "sustainability"),
            List.of(
                new SkillSeed(skills.get("java"), "EXPERT", 8, "Spring Boot APIs for municipal portals"),
                new SkillSeed(skills.get("spring-boot"), "EXPERT", 7, "Transaction & outbox reliability"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 7, "Indexing & query tuning"),
                new SkillSeed(skills.get("react"), "ADVANCED", 4, "Internal admin dashboards")
            )
        );

        User b2 = saveUser(
            emailFor(interactiveDevMode, "arjun@synergia.local", "builder-arjun"), "USER",
            "arjun-deshmukh", "Arjun Deshmukh",
            "UI engineer focused on GIGW/WCAG 2.2 keyboard navigation & low-bandwidth React",
            "Rebuilds public service forms for screen-reader users and entry-level library machines; tests regularly with NVDA.",
            "Pune, MH", "Asia/Kolkata", null, null,
            "AVAILABLE", 20, "SENIOR", hash,
            List.of("Frontend Engineer", "Accessibility Lead"), List.of("accessibility", "education", "software-systems"),
            List.of(
                new SkillSeed(skills.get("react"), "EXPERT", 6, "Accessible ARIA widgets"),
                new SkillSeed(skills.get("javascript"), "EXPERT", 7, "Zero-dependency vanilla DOM fallback"),
                new SkillSeed(skills.get("accessibility-wcag"), "EXPERT", 5, "NVDA & VoiceOver audits"),
                new SkillSeed(skills.get("ux-research"), "INTERMEDIATE", 3, "School accessibility testing")
            )
        );

        User b3 = saveUser(
            emailFor(interactiveDevMode, "ananya@synergia.local", "builder-ananya"), "USER",
            "ananya-chatterjee", "Ananya Chatterjee",
            "Hydrology data analyst & civic GIS script author",
            "Turns ward-level CSVs, bus feeder timetables, and watershed logger exports into transparent open maps.",
            "Kolkata, WB", "Asia/Kolkata", null, null,
            "AVAILABLE", 18, "INTERMEDIATE", hash,
            List.of("Data Analyst", "Domain Researcher"), List.of("sustainability", "public-services"),
            List.of(
                new SkillSeed(skills.get("python"), "ADVANCED", 5, "Pandas & shapely geospatial scripts"),
                new SkillSeed(skills.get("data-analysis"), "ADVANCED", 5, "Watershed runoff & transit equity"),
                new SkillSeed(skills.get("postgresql"), "INTERMEDIATE", 3, "Spatial aggregate queries"),
                new SkillSeed(skills.get("domain-research"), "ADVANCED", 4, "Panchayat water board interviews")
            )
        );

        User b4 = saveUser(
            emailFor(interactiveDevMode, "vikram@synergia.local", "builder-vikram"), "USER",
            "vikramaditya-joshi", "Vikramaditya Joshi",
            "Low-power ESP32/IN865 firmware developer & KiCad board designer",
            "Builds solar and coin-cell telemetry loggers tested for monsoon humidity and voltage swings.",
            "Ahmedabad, GJ", "Asia/Kolkata", null, null,
            "AVAILABLE", 22, "SENIOR", hash,
            List.of("Hardware Engineer", "Firmware"), List.of("hardware-iot", "sustainability"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "EXPERT", 8, "ESP32 & STM32 sleep optimization"),
                new SkillSeed(skills.get("pcb-hardware"), "ADVANCED", 6, "4-layer tropicalized sensor boards"),
                new SkillSeed(skills.get("python"), "INTERMEDIATE", 4, "Bench fixture serial loggers")
            )
        );

        User b5 = saveUser(
            emailFor(interactiveDevMode, "nandini@synergia.local", "builder-nandini"), "USER",
            "nandini-iyer", "Nandini Iyer",
            "Service designer simplifying relief-camp & ITI paper checklists",
            "Shadows ASHA workers, shelter coordinators, and co-op staff before sketching a single screen.",
            "Chennai, TN", "Asia/Kolkata", null, null,
            "LIMITED", 12, "INTERMEDIATE", hash,
            List.of("Product Designer", "UX Researcher"), List.of("accessibility", "public-services", "education"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 5, "Compact 360px phone forms"),
                new SkillSeed(skills.get("ux-research"), "ADVANCED", 6, "Bilingual relief camp walks"),
                new SkillSeed(skills.get("technical-writing"), "INTERMEDIATE", 4, "Printable laminated desk cards")
            )
        );

        User b6 = saveUser(
            emailFor(interactiveDevMode, "siddharth@synergia.local", "builder-siddharth"), "USER",
            "siddharth-menon", "Siddharth Menon",
            "Application security engineer focused on offline browser storage & DPDP hygiene",
            "Audits shared clinic terminals, CSV formula safety, and token-rotation APIs.",
            "Thiruvananthapuram, KL", "Asia/Kolkata", null, null,
            "AVAILABLE", 15, "SENIOR", hash,
            List.of("Security Reviewer", "DevOps"), List.of("software-systems", "public-services"),
            List.of(
                new SkillSeed(skills.get("security-appsec"), "EXPERT", 7, "Browser storage & OWASP ASVS checks"),
                new SkillSeed(skills.get("docker-devops"), "ADVANCED", 5, "Rootless container deployments"),
                new SkillSeed(skills.get("java"), "INTERMEDIATE", 4, "Spring Security filter hardening")
            )
        );

        User b7 = saveUser(
            emailFor(interactiveDevMode, "prerna@synergia.local", "builder-prerna"), "USER",
            "prerna-joshi", "Prerna Joshi",
            "Former ITI workshop instructor & multilingual curriculum writer",
            "Converts dense safety checklists and Class 6-8 maths worksheets into low-ink Hindi/English PDFs.",
            "Jaipur, RJ", "Asia/Kolkata", null, null,
            "AVAILABLE", 16, "INTERMEDIATE", hash,
            List.of("Documentation", "Contributor"), List.of("education", "accessibility"),
            List.of(
                new SkillSeed(skills.get("technical-writing"), "EXPERT", 6, "ITI workshop playbooks"),
                new SkillSeed(skills.get("react"), "INTERMEDIATE", 3, "Checklist preview apps"),
                new SkillSeed(skills.get("domain-research"), "ADVANCED", 5, "Government school printer constraints")
            )
        );

        User b8 = saveUser(
            emailFor(interactiveDevMode, "imran@synergia.local", "builder-imran"), "USER",
            "imran-qureshi", "Imran Qureshi",
            "Python & SQL engineer optimizing e-bus charging & municipal SLA queues",
            "Writes deterministic ToD tariff charging schedules and civic portal bottleneck diagnostics.",
            "Hyderabad, TS", "Asia/Kolkata", null, null,
            "LIMITED", 10, "INTERMEDIATE", hash,
            List.of("Data Engineer", "Backend"), List.of("sustainability", "software-systems"),
            List.of(
                new SkillSeed(skills.get("python"), "ADVANCED", 5, "Deterministic MILP/ToD tariff schedules"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 5, "Window function bottleneck queries"),
                new SkillSeed(skills.get("data-analysis"), "INTERMEDIATE", 4, "Approval SLA turnaround baselines")
            )
        );

        // 2. Organizations (6 distinct Indian civic/water/school/transit/clinic/co-op entities)
        Organization shelterOrg = saveOrg(
            "Coastal & Flood Relief Cell Kerala", "kerala-flood-relief-cell",
            "Kerala district civic & disaster preparedness office coordinating monsoon relief camps in schools, coastal setback clearances, and NGO supply depots.",
            "CIVIC", null, "VERIFIED", orgLeadHousing
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), shelterOrg.getId(), b6.getId(), "CHALLENGE_MANAGER"));
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), shelterOrg.getId(), b1.getId(), "MEMBER"));

        Organization waterOrg = saveOrg(
            "Sahyadri Watershed Trust", "sahyadri-watershed-trust",
            "Community watershed cooperative maintaining check-dam gauges, silt turbidity nodes, and small-farm irrigation intakes.",
            "NONPROFIT", null, "VERIFIED", orgLeadWater
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), waterOrg.getId(), b4.getId(), "CHALLENGE_MANAGER"));

        Organization eduOrg = saveOrg(
            "VidyaSetu Open School Collective", "vidyasetu-school-collective",
            "Nineteen-school cooperative developing accessible STEM diagrams, Bharati Braille proofing utilities, and ITI shop checklists.",
            "UNIVERSITY", null, "VERIFIED", orgLeadEdu
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), eduOrg.getId(), b2.getId(), "MEMBER"));

        Organization transitOrg = saveOrg(
            "Namma Transit Mobility Lab", "namma-transit-mobility-lab",
            "Urban bus and paratransit operations group improving accessible bus bays, shaded waiting shelters, and e-bus depot charging.",
            "CIVIC", null, "VERIFIED", orgLeadTransit
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), transitOrg.getId(), b8.getId(), "CHALLENGE_MANAGER"));

        Organization clinicOrg = saveOrg(
            "ArogyaSeva Mohalla Clinics", "arogyaseva-mohalla-clinics",
            "Primary health centre network coordinating multilingual clinic volunteers and summer heat-wave waiting spaces.",
            "COMMUNITY", null, "UNVERIFIED", orgLeadClinic
        );

        Organization coldOrg = saveOrg(
            "KrishiSheet Rural Cold-Chain Co-op", "krishisheet-cold-chain-coop",
            "Farmer producer cooperative operating solar walk-in milk chillers, PHC cold rooms, and mandi logistics.",
            "STARTUP", null, "VERIFIED", orgLeadCold
        );

        // 3. Challenges (14 PUBLISHED + 6 CLOSED + 2 PENDING_REVIEW + 2 DRAFT)
        Instant now = Instant.now();

        Challenge ch1 = saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("public-services"),
            "monsoon-relief-shelter-intake-roster",
            "Monsoon Relief Shelter Intake & Bed Count Roster (Offline Tablet Mode)",
            "Replace paper registers at monsoon relief camps in schools with an offline-ready Android tablet intake tool that syncs safely when mobile data returns.",
            "During heavy monsoon flooding, school relief camps lose 4G coverage and run on shared Android tablets. Volunteers currently hand-write family intake sheets and re-enter totals at the taluk desk next morning, causing delayed ration and cot dispatches.",
            "A conflict-safe web intake desk keeping local shift logs encrypted per operator session, reconciling cot counts against taluk headquarters cleanly.",
            "Must operate without cell service for 12 hours, zero PII in browser localStorage/public caches, and clean CSV export immune to formula injection.",
            "Working React client, Spring/PostgreSQL sync spec, offline conflict unit tests, and 1-page volunteer desk card.",
            "Teams of 2-5 covering React accessibility, backend sync, and storage threat review.",
            "ADVANCED", "TEAM", "PUBLISHED", true, 5,
            "Civic emergency operations mini-grant arranged directly by Coastal & Flood Relief Cell Kerala", "INR", 28000000L,
            now.minus(Duration.ofDays(20)), now.plus(Duration.ofDays(18)), now.plus(Duration.ofDays(45)),
            List.of("offline-sync", "monsoon-relief", "dpdp-privacy"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("security-appsec")),
            48
        );

        Challenge ch2 = saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("hardware-iot"),
            "lorawan-storm-drain-silt-probe",
            "LoRaWAN IN865 Storm-Drain Silt & Turbidity Probe Under ₹4,500/Node",
            "Build an open-hardware optical backscatter node tuned for India IN865 MHz to warn panchayat water committees when check-dam silt spikes overnight.",
            "Imported continuous turbidity probes cost ₹1,10,000 apiece and choke on agricultural runoff within a week. Rural watershed trusts need a low-cost submerged optical pair on IN865 LoRaWAN that village operators can wipe clean with a brush.",
            "KiCad PCB schematics, C/Python sleep firmware lasting 90 days on a solar 18650 pack, and 72-hour mud-bucket calibration logs.",
            "BOM must stay under ₹4,500 at 50-unit batches on Robu/Indian parts lists; IN865 (865-867 MHz) ISM band; deep sleep under 120 µA; IP65 connector housing.",
            "KiCad Gerber zip, C/Python firmware repo, NTU calibration spreadsheet, and PVC housing cut list.",
            "Solo hardware builders or small firmware/PCB pairs.",
            "EXPERT", "EITHER", "PUBLISHED", false, 4,
            "Field pilot parts stipend from Sahyadri Watershed Trust", "INR", 35000000L,
            now.minus(Duration.ofDays(14)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(60)),
            List.of("lorawan-in865", "watershed", "open-hardware"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")),
            41
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("accessibility"),
            "keyboard-chemistry-diagram-navigator",
            "Keyboard-Navigable Organic Chemistry Equation & Diagram Reader",
            "Give visually impaired Class 11-12 NCERT Chemistry students semantic keyboard navigation over reaction diagrams currently trapped inside PNG sheets.",
            "School chemistry quizzes routinely embed cropped reaction PNGs with two words of alt text, leaving visually impaired students dependent on scribes during timed tests.",
            "A WCAG 2.2 AA React component letting students arrow through reactants, catalysts, electron arrows, and balanced products in NVDA or VoiceOver.",
            "Runs 100% client-side with zero external speech API charges; full keyboard focus indicators and ARIA live announcements.",
            "Interactive component library, axe-core + manual NVDA verification notes, and 10 converted sample NCERT reaction problems.",
            "Frontend accessibility engineers and STEM educators.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Open curriculum accessibility fellowship", "INR", 15000000L,
            now.minus(Duration.ofDays(11)), now.plus(Duration.ofDays(21)), now.plus(Duration.ofDays(49)),
            List.of("wcag", "ncert-stem", "screen-reader"),
            List.of(skills.get("react"), skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("ux-research")),
            36
        );

        Challenge ch4 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("sustainability"),
            "bus-stop-shade-heat-exposure-map",
            "City Bus Stop Shade Deficit & Heat Exposure Priority Map",
            "Join municipal street-tree CSVs with bus boarding counts and surface heat bands to rank which concrete bus stops need shade shelters first.",
            "Civic horticultural drives plant avenue trees in uniform stretches instead of prioritizing exposed concrete bus bays where commuters wait 20 minutes in 42°C summer afternoons.",
            "A transparent Python and PostgreSQL ranking notebook plus static GeoJSON export that ward committees and resident associations can inspect line by line.",
            "Must use open public GTFS and municipal tree tables only; every weight formula must be editable and non-opaque.",
            "Reproducible Python script, PostgreSQL aggregation view, methodology note, and ward ranking export.",
            "Open to solo analysts or pairs.",
            "INTERMEDIATE", "EITHER", "PUBLISHED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(8)), now.plus(Duration.ofDays(29)), now.plus(Duration.ofDays(54)),
            List.of("transit", "urban-heat", "open-data"),
            List.of(skills.get("python"), skills.get("data-analysis"), skills.get("postgresql")),
            34
        );

        Challenge ch5 = saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("software-systems"),
            "coastal-building-plan-sla-analyzer",
            "Coastal & Flood-Zone Building Plan Approval & SLA Bottleneck Analyzer",
            "Pinpoint which flood-setback, drainage, and fire-NOC checklists send single-window residential building permits into three-month resubmission loops.",
            "Coastal homeowners submitting single-window municipal building plans get bounced between CRZ setback, drainage, and fire cells without clear consolidated correction codes, delaying approvals past 75 days.",
            "An anonymized CSV ingest tool and stage-turnaround breakdown highlighting repeat correction codes without exposing homeowner identities.",
            "All owner names, phone numbers, and plot door numbers must be stripped on import before persistence.",
            "CSV sanitizer, PostgreSQL bottleneck views, and reproducible benchmark fixture anonymized from 400 permits.",
            "Backend/SQL and data builders.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Civic governance reporting stipend", "INR", 17500000L,
            now.minus(Duration.ofDays(6)), now.plus(Duration.ofDays(27)), now.plus(Duration.ofDays(62)),
            List.of("permits", "urban-governance", "analytics"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("data-analysis")),
            27
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("education"),
            "bilingual-trade-shop-signoff-sheets",
            "Bilingual ITI Workshop Sign-Off & Tool Safety Checklist",
            "Let evening fitter and electrician ITI instructors record safety pass-offs on phones in English and Hindi/Tamil without workshop Wi-Fi.",
            "ITI instructors tick electrical lockout-tagout and lathe safety checks on oiled paper sheets across two language batches, spending two hours re-typing attendance every Friday.",
            "A 360px phone checklist screen supporting offline queued check-offs and printable weekly cohort sign-off sheets.",
            "Zero external accounts for trainees; exports standard Excel/CSV attendance summary cleanly.",
            "Mobile web UI, bilingual term glossary JSON, and instructor walkthrough guide.",
            "Designers, technical writers, and React builders.",
            "BEGINNER", "EITHER", "PUBLISHED", false, 3,
            "Vocational curriculum micro-grant", "INR", 9500000L,
            now.minus(Duration.ofDays(5)), now.plus(Duration.ofDays(33)), now.plus(Duration.ofDays(68)),
            List.of("iti-vocational", "bilingual", "mobile"),
            List.of(skills.get("react"), skills.get("product-design"), skills.get("technical-writing")),
            22
        );

        Challenge ch7 = saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("public-services"),
            "clinic-interpreter-shift-matrix",
            "Mohalla Clinic Hindi & Regional Language Volunteer Shift Matrix",
            "Coordinate volunteer patient-navigation helpers across five neighborhood mohalla clinics without keeping any patient health details.",
            "Clinic coordinators pass a shared spreadsheet around via messaging every Wednesday, causing accidental double-shifts and exposing personal mobile numbers to every volunteer.",
            "Conflict-checked helper shift scheduling grid keyed purely by clinic block and language pair.",
            "Must store zero patient names, ABHA IDs, or chart notes inside scheduling tables.",
            "Scheduling REST API, conflict test suite, and coordinator roster screen.",
            "Teams of 2-4.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            null, null, null,
            now.minus(Duration.ofDays(4)), now.plus(Duration.ofDays(22)), now.plus(Duration.ofDays(47)),
            List.of("mohalla-clinic", "scheduling", "dpdp-privacy"),
            List.of(skills.get("spring-boot"), skills.get("postgresql"), skills.get("ux-research")),
            25
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("software-systems"),
            "library-daisy-audiobook-repair-tracker",
            "Library Spoken-Word MP3 & Daisy Player Repair Bench Tracker",
            "Help Indian public library staff track jammed tactile keys, battery swaps, and returned parts across senior-citizen audio players.",
            "Regional talking-book libraries repair 90 loaned players a month in a back room using paper slips tucked inside battery doors.",
            "Clean workbench ticket tracker linking unit serial number, common spare part stock, and reader wait queue.",
            "Fast barcode-optional lookup and zero member PII saved alongside bench repair tickets.",
            "Lightweight Spring/React ticket bench and CSV parts reorder sheet.",
            "Solo full-stack or frontend+docs duo.",
            "BEGINNER", "SOLO", "PUBLISHED", false, 1,
            "Library technology volunteer award", "INR", 7500000L,
            now.minus(Duration.ofDays(4)), now.plus(Duration.ofDays(24)), now.plus(Duration.ofDays(52)),
            List.of("libraries", "repair", "inventory"),
            List.of(skills.get("react"), skills.get("postgresql"), skills.get("accessibility-wcag")),
            18
        );

        Challenge ch9 = saveChallenge(
            coldOrg.getId(), orgLeadCold.getId(), cats.get("hardware-iot"),
            "village-milk-cooler-defrost-logger",
            "Village Milk-Collection Cooler Defrost & Buzzer Logger Under ₹2,000",
            "Catch late-night bulk-milk chiller failures early with a ₹2,000 dual-sensor thermistor box that logs local CSVs and sounds a hallway buzzer at 8°C.",
            "Rural milk-collection centres lost entire evening tanker batches when aging chiller timers stayed stuck overnight during power fluctuations.",
            "Two-probe ESP32 logger writing hourly CSVs over local Wi-Fi plus buzzer relay alarm when above 8°C for 30 minutes.",
            "Uses safe isolated low-voltage probes; never touches compressor mains wiring; BIS-safe enclosure guidance and zero cloud fees.",
            "Wiring diagram, Arduino/ESP-IDF code, threshold hysteresis test logs, and printable operator checklist.",
            "Hardware and embedded builders.",
            "INTERMEDIATE", "EITHER", "PUBLISHED", false, 3,
            "Co-op equipment bench grant", "INR", 12500000L,
            now.minus(Duration.ofDays(3)), now.plus(Duration.ofDays(26)), now.plus(Duration.ofDays(58)),
            List.of("dairy-coop", "cold-storage", "esp32"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")),
            31
        );

        saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("public-services"),
            "ward-nala-photo-exif-stripper",
            "Ward Nala & Storm-Drain Maintenance Photo EXIF Stripper",
            "Let ward crews log clogged culvert grates with a browser upload tool that strips camera metadata while preserving drain ID and inspection pin.",
            "Watershed volunteers send compressed messaging screenshots without drain numbers, or raw camera uploads containing home GPS headers.",
            "Mobile-friendly upload screen stripping private EXIF camera tags client/server side and attaching clean GeoJSON inspection notes.",
            "No proprietary mobile app install needed; safe MIME + image re-encoding validation.",
            "Browser form, Java image sanitizer test, and inspection log table.",
            "Beginner-friendly team challenge.",
            "BEGINNER", "TEAM", "PUBLISHED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(2)), now.plus(Duration.ofDays(31)), now.plus(Duration.ofDays(64)),
            List.of("stormwater", "exif-privacy", "civic"),
            List.of(skills.get("java"), skills.get("security-appsec"), skills.get("react")),
            15
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("education"),
            "physics-usb-oscilloscope-csv-cleaner",
            "College Physics Pocket USB Oscilloscope CSV Cleaner (Under ₹3,000 Scopes)",
            "Fix malformed UTF-8 headers and dropped sample lines from budget ₹3,000 USB scopes so college lab batches never waste half a period debugging spreadsheets.",
            "BSc and diploma physics labs spend 25 minutes of every practical period trying to clean BOM characters and inconsistent decimal commas exported by cheap USB oscilloscopes.",
            "Drag-and-drop local browser sanitizer normalizing timestamps, detecting clipped channels, and exporting clean CSV/SVG step plots.",
            "100% browser execution; works offline on shared college lab computers.",
            "Static client-side utility + test corpus of sample scope CSV dumps.",
            "Solo developer or student engineer.",
            "BEGINNER", "SOLO", "PUBLISHED", false, 1,
            null, null, null,
            now.minus(Duration.ofDays(2)), now.plus(Duration.ofDays(34)), now.plus(Duration.ofDays(65)),
            List.of("stem-labs", "csv", "college-labs"),
            List.of(skills.get("javascript"), skills.get("data-analysis"), skills.get("product-design")),
            14
        );

        saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("accessibility"),
            "storefront-ramp-door-clearance-registry",
            "Shopfront Step Height, Ramp Slope & Door Clearance Registry",
            "Publish factual street-access measurements, step height in cm, ramp gradient, and entrance width beyond vague star ratings.",
            "Wheelchair and walker users rely on vague accessible tags only to encounter an 8 cm kerb step or narrow shutter door at the shop.",
            "Structured municipal review & volunteer field survey tool with verified photo evidence links and accessible public map filters.",
            "Strict WCAG AA keyboard form + moderated entry publication.",
            "Field survey form, PostgreSQL clearance schema, and exportable ward GeoJSON.",
            "Teams of 2-4.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Neighbourhood accessibility fellowship", "INR", 12000000L,
            now.minus(Duration.ofDays(2)), now.plus(Duration.ofDays(28)), now.plus(Duration.ofDays(60)),
            List.of("wheelchair-access", "field-survey", "rpwd"),
            List.of(skills.get("react"), skills.get("accessibility-wcag"), skills.get("ux-research")),
            20
        );

        saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("sustainability"),
            "depot-ev-van-charger-load-balancer",
            "E-Bus & Utility Van Depot Charger Load Balancer (ToD Tariff)",
            "Schedule 14 municipal service vans and feeder buses across six 11 kW chargers during off-peak DISCOM tariff windows without tripping the depot feeder.",
            "DISCOM peak demand penalties spike when every driver plugs in simultaneously at 6 PM, even when half the feeder vehicles ran under 35 km that day.",
            "Deterministic charging schedule generator factoring route departure times, minimum SOC targets, and DISCOM Time-of-Day windows.",
            "Explainable algorithmic rules with full conflict logs; zero black-box scheduling.",
            "Python/Java scheduler library, CSV tariff importer, and dispatch operator shift preview.",
            "Engineers interested in EV depot and DISCOM tariff scheduling.",
            "ADVANCED", "TEAM", "PUBLISHED", false, 4,
            "Clean fleet pilot stipend", "INR", 24000000L,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(32)), now.plus(Duration.ofDays(70)),
            List.of("ev-fleet", "load-balancing", "tod-tariff"),
            List.of(skills.get("java"), skills.get("python"), skills.get("data-analysis")),
            17
        );

        saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("software-systems"),
            "scanned-invoice-high-contrast-table-reader",
            "Local High-Contrast PDF Table Extractor for Gram Panchayat & NGO Accounts",
            "Convert scanned multi-column vendor bills into keyboard-navigable high-contrast HTML/CSV tables locally for low-vision bookkeepers.",
            "Nonprofit treasurers with low vision receive vendor invoices as flat scanned PDFs with tiny 7pt gray line items that screen magnifiers turn blurry.",
            "Offline-only table extraction pipeline producing high-contrast navigable HTML/CSV outputs with explicit cell confidence highlights.",
            "Invoices contain PAN/GST/bank numbers and must never leave the local machine.",
            "Local parser, high-contrast keyboard viewer, and regression test invoices.",
            "Teams of 2-3.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 3,
            "Civic bookkeeping accessibility grant", "INR", 16000000L,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(35)), now.plus(Duration.ofDays(72)),
            List.of("invoices", "low-vision", "local-first"),
            List.of(skills.get("python"), skills.get("accessibility-wcag"), skills.get("react")),
            16
        );

        // 4. Six Completed/Closed Challenges Powering the Public Impact Registry
        Challenge chClosed1 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("accessibility"),
            "kerb-ramp-field-audit-companion",
            "Footpath Kerb-Ramp Slope & Tactile Paving Field Audit Companion",
            "Standardized GIGW & RPWD 2016 footpath slope and tactile-tile inspection workflow replacing paper field sheets.",
            "Smart City accessibility teams needed uniform kerb measurements across ward junctions to prioritize civil repair crews.",
            "Accessible mobile field form producing reproducible GeoJSON footpath repair queues.",
            "Offline capture + WCAG AA UI.",
            "Inspection web app, rubric criteria, and GIS export.",
            "Completed pilot cohort.",
            "INTERMEDIATE", "TEAM", "CLOSED", false, 4,
            "Urban Accessibility Award", "INR", 20000000L,
            now.minus(Duration.ofDays(95)), now.minus(Duration.ofDays(62)), now.minus(Duration.ofDays(14)),
            List.of("rpwd", "kerb-ramps", "field-audit"),
            List.of(skills.get("react"), skills.get("accessibility-wcag"), skills.get("postgresql")),
            64
        );
        seedCompletedSolution(
            chClosed1, "Indiranagar Field Crew", b2, b5, orgLeadTransit,
            "Municipal Footpath Kerb-Ramp & Tactile Inspection Tool",
            "Used by six Smart City footpath inspectors across 112 ward corners during a two-month concrete repair audit, replacing manual spreadsheet re-entry.",
            "Evaluated alongside municipal RPWD accessibility auditors across 112 junctions; passed axe-core and NVDA/VoiceOver checks.",
            "Compressing inspection photos on-device before upload cut cellular data use roughly 70% along outer feeder corridors.",
            "Add municipal grievance portal webhook export next quarter.",
            null,
            "PUBLISHER_CONFIRMED",
            List.of(
                new MetricSeed("Intersections Audited", "112", "junctions", "18 junctions/week", "Timestamped inspector submissions across 8 wards", null, "PUBLISHER_CONFIRMED"),
                new MetricSeed("Entry Time per Corner", "42", "seconds", "135 seconds (paper sheet)", "Timed field comparison over 30 corners", null, "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(12))
        );

        Challenge chClosed2 = saveChallenge(
            coldOrg.getId(), orgLeadCold.getId(), cats.get("hardware-iot"),
            "clinic-cold-chain-fridge-watchdog",
            "PHC Vaccine Cold-Chain Excursion Logger & Nurse-Station Buzzer",
            "Low-power dual-probe vaccine ILR fridge monitor with audible nurse-station buzzer during extended rural grid outages.",
            "Rural PHCs lacked multi-day battery backup logging when overnight grid outages warmed vaccine compartments past 8°C.",
            "Calibrated open firmware and clinic log viewer running 14+ days on backup LiFePO4 pack.",
            "Outage battery life ≥ 14 days; BOM under ₹4,200.",
            "Firmware source, chamber calibration table, and buzzer wiring.",
            "Completed hardware cohort.",
            "ADVANCED", "TEAM", "CLOSED", false, 4,
            "Rural Cold-Chain Grant", "INR", 32000000L,
            now.minus(Duration.ofDays(112)), now.minus(Duration.ofDays(78)), now.minus(Duration.ofDays(22)),
            List.of("cold-chain", "iot", "rural-phc"),
            List.of(skills.get("embedded-iot"), skills.get("python"), skills.get("docker-devops")),
            59
        );
        seedCompletedSolution(
            chClosed2, "Punjab Cold-Chain Builders", b4, b3, orgLeadCold,
            "Dual-Probe PHC Vaccine Fridge Outage Monitor & Alarm",
            "Engineered a dual-thermistor logger with latching buzzer alert and 16.4-day LiFePO4 standby autonomy verified across 14 simulated power brownouts.",
            "Bench-tested inside an environmental chamber cycling 2°C–38°C across 14 simulated rural grid outages with NABL-calibrated reference probe.",
            "Swapping OLED screens for a tiny bi-color status LED plus piezo chime lowered standby current draw by 62%.",
            "Publish printable snap-fit DIN mount for older PHC vaccine ILR refrigerators.",
            null,
            "PLATFORM_VERIFIED",
            List.of(
                new MetricSeed("Blackout Battery Autonomy", "16.4", "days", "14 day minimum", "Continuous chamber draw log at 25°C", null, "PLATFORM_VERIFIED"),
                new MetricSeed("Unit Parts Cost (50-lot)", "₹3,450", "per unit", "₹4,200 ceiling", "Robu.in / Lamington Rd 50-lot BOM quote", null, "PUBLISHER_CONFIRMED")
            ),
            now.minus(Duration.ofDays(20))
        );

        Challenge chClosed3 = saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("education"),
            "community-radio-math-workbook-composer",
            "Low-Ink Community Radio Math Worksheet Generator",
            "Produce compact, monochrome printable math packets matched to regional community radio lesson broadcasts.",
            "Students tuning into regional educational radio lessons lacked affordable matching printed problem sets on school duplicator paper.",
            "Deterministic PDF generator creating crisp 2-page packets under 150 KB.",
            "Maximum 150 KB per weekly booklet; high contrast monochrome output.",
            "Python CLI, teacher form preview, and sample Class 6-8 NCERT-aligned templates.",
            "Completed education cohort.",
            "BEGINNER", "TEAM", "CLOSED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(102)), now.minus(Duration.ofDays(72)), now.minus(Duration.ofDays(29)),
            List.of("open-education", "print-ready"),
            List.of(skills.get("python"), skills.get("technical-writing"), skills.get("react")),
            49
        );
        seedCompletedSolution(
            chClosed3, "Chennai Mudra Co-op", b7, b2, orgLeadEdu,
            "Monochrome Radio-Aligned Math Packet Composer",
            "Built a static worksheet builder generating 12 weeks of crisp high-contrast math packets that cut toner consumption roughly in thirds on school duplicators.",
            "Reviewed by four government middle-school teachers for readability and ink density on recycled paper.",
            "Replacing filled gray boxes with cross-hatched SVG grid strokes prevented ink smudging on older school duplicators.",
            "Add Tamil and Hindi teacher answer-key sidecars.",
            null,
            "EVIDENCE_ATTACHED",
            List.of(
                new MetricSeed("Page Toner Ink Density", "6.2", "% page area", "19% standard workbook PDF", "Grayscale raster pixel coverage test", null, "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(28))
        );

        Challenge chClosed4 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("software-systems"),
            "bmtc-feeder-detour-checker",
            "BMTC Feeder Accessible Bay Detour & Lift Outage Diff Checker",
            "Cross-check daily utility road-cutting notices against GTFS accessible stops so dispatchers flag blocked feeder bays before 6 AM.",
            "Temporary water-main closures frequently block wheelchair bus bays for days before dispatch bulletins catch the detour impact.",
            "Automated street-segment diff pipeline flagging affected accessible stops every morning.",
            "Runs locally on city depot schedules; exports plain-text dispatcher alerts.",
            "Java diff engine, PostGIS query suite, and dispatch alert digest.",
            "Completed cohort.",
            "INTERMEDIATE", "TEAM", "CLOSED", false, 4,
            "Transit Reliability Stipend", "INR", 16000000L,
            now.minus(Duration.ofDays(88)), now.minus(Duration.ofDays(55)), now.minus(Duration.ofDays(18)),
            List.of("gtfs", "bmtc-feeder", "civic-ops"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("data-analysis")),
            52
        );
        seedCompletedSolution(
            chClosed4, "Majestic Dispatch Group", b8, b1, orgLeadTransit,
            "Automated GTFS Wheelchair Stop Detour Checker",
            "Caught 98.4% of kerb-bay construction conflicts across 42 municipal road-cutting notices before morning accessible bus rollouts.",
            "Validated historically against six weeks of BWSSB/road utility closure notices and depot dispatch logs.",
            "Normalizing Road/Rd, Cross, and Main variants alongside Pin/Ward tokens eliminated most missed matches.",
            "Publish RSS/webhook adapter for feeder shuttle coordinators.",
            null,
            "PUBLISHER_CONFIRMED",
            List.of(
                new MetricSeed("Detour Conflict Detection Rate", "98.4", "% notices", "61% manual review", "6-week historical road notice vs dispatch audit", null, "PUBLISHER_CONFIRMED"),
                new MetricSeed("Morning Triage Runtime", "3.4", "seconds", "35 minutes manual scan", "Full 1,400-stop GTFS pass", null, "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(16))
        );

        Challenge chClosed5 = saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("accessibility"),
            "braille-embosser-brf-linter",
            "Batch .brf Page-Break & Margin Linter for Bharati Braille Embossers",
            "Detect orphaned mathematical expressions and line-wrap overflows inside Bharati/Nemeth .brf files before embossing heavy braille sheets.",
            "Braille transcribers often discover formatting wrap glitches only after feeding 180 pages of thick tractor paper through a school embosser.",
            "Fast command-line and browser `.brf` file inspector catching width, page-number, and orphan heading errors in under a second.",
            "Must handle 40-cell and 32-cell carriage modes strictly offline.",
            "Browser/CLI linter, rule explanations, and test `.brf` corpus.",
            "Completed accessibility cohort.",
            "INTERMEDIATE", "SOLO", "CLOSED", false, 1,
            null, null, null,
            now.minus(Duration.ofDays(76)), now.minus(Duration.ofDays(49)), now.minus(Duration.ofDays(19)),
            List.of("bharati-braille", "nemeth", "transcribers"),
            List.of(skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("technical-writing")),
            44
        );
        seedCompletedSolution(
            chClosed5, "40-Cell Bharati Guild", b2, b7, orgLeadEdu,
            "Offline .brf Margin & Orphan Linter for Bharati Braille",
            "Scanned 180-page Class 9 algebra workbooks in 0.4 seconds before embossing, catching 14 pagination defects without cloud uploads.",
            "Confirmed by two certified Bharati Braille transcribers against production embosser test batches.",
            "Treating Nemeth math block indicators separately avoided false positives on long fraction lines.",
            "Add Bharati contracted script table hints.",
            null,
            "EVIDENCE_ATTACHED",
            List.of(
                new MetricSeed("Pre-Emboss Defects Caught", "14", "issues/book", "Discovered post-print", "Audited 3 Class 9 algebra `.brf` volumes", null, "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(18))
        );

        Challenge chClosed6 = saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("sustainability"),
            "village-borewell-nitrate-strip-reader",
            "Card-Calibrated Camera Reader for Village Borewell Nitrate Test Strips",
            "Remove shade and dusk white-balance guesswork when gram panchayat volunteers photograph ₹80 colorimetric nitrate strips.",
            "Field workers reading strips under tubelight vs harsh midday sun frequently misread the BIS IS 10500 (45 mg/L) nitrate threshold.",
            "Color-chart calibration pipeline correcting phone photos against printed 6-patch reference cards.",
            "Outputs explicit uncertainty ranges rather than false clinical pass/fail claims.",
            "Color correction script, printable gray/color reference card PDF, and spectrophotometer test curve.",
            "Completed cohort.",
            "ADVANCED", "TEAM", "CLOSED", false, 3,
            "Watershed Citizen Science Prize", "INR", 22500000L,
            now.minus(Duration.ofDays(120)), now.minus(Duration.ofDays(84)), now.minus(Duration.ofDays(31)),
            List.of("borewell-water", "colorimetry", "bis-is10500"),
            List.of(skills.get("python"), skills.get("data-analysis"), skills.get("domain-research")),
            55
        );
        seedCompletedSolution(
            chClosed6, "Mula-Mutha Volunteers", b3, b4, orgLeadWater,
            "White-Balance Calibrated Nitrate Strip Reader",
            "Achieved ±2.1 mg/L mean error against bench spectrophotometry across 60 village borewell water samples photographed under mixed outdoor and veranda light.",
            "Cross-checked against Pune hydrology lab spectrophotometer across 60 rural borewell samples against BIS IS 10500 limits.",
            "Matte laser-printed reference cards prevented specular phone-flash glare that skewed smartphone AWB.",
            "Extend reference swatches to fluoride and iron field strips.",
            null,
            "PLATFORM_VERIFIED",
            List.of(
                new MetricSeed("Mean Nitrate Calibration Error", "2.1", "mg/L", "±8.5 mg/L visual estimate", "60 paired strip vs lab spec tests", null, "PLATFORM_VERIFIED")
            ),
            now.minus(Duration.ofDays(30))
        );

        // 5. Two PENDING_REVIEW & Two DRAFT Challenges for Governance / Dashboard Demos
        saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("public-services"),
            "neighborhood-cooling-center-capacity-board",
            "Summer Heat-Action Cooling Shelter Seat & Transit Capacity Board",
            "Let public libraries and community halls broadcast available shaded or cooled seats during heatwave warnings under 100 KB per load.",
            "During May heatwave alerts, senior citizens ride buses across wards only to find community cooling halls already at capacity.",
            "High-contrast public capacity board with 1-click coordinator headcount updates.",
            "Must load cleanly under 100 KB on entry-level Android phones; WCAG AAA contrast.",
            "Public board, coordinator PIN view, and mobile stress-test summary.",
            "Open to civic web builders.",
            "BEGINNER", "EITHER", "PENDING_REVIEW", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(50)),
            List.of("heatwave-action", "libraries"),
            List.of(skills.get("react"), skills.get("accessibility-wcag")),
            5
        );

        saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("accessibility"),
            "prescription-bottle-large-print-instructions",
            "Large-Print Bilingual (Hindi / English) PHC Medication Timing Sheet Generator",
            "Generate tear-off dosing icons for PHC dispensers helping elderly patients manage morning/evening pill schedules.",
            "Handwritten OPD dosing abbreviations confuse elderly or semi-literate patients taking four tablets with different food schedules.",
            "Offline browser layout tool printing clean visual time-of-day dosing sheets with plain-language icons.",
            "Strictly stateless: prints directly via browser print CSS without saving patient names.",
            "Print layout builder, pharmacist usability feedback, and language packs.",
            "Designers and frontend builders.",
            "BEGINNER", "EITHER", "PENDING_REVIEW", false, 3,
            null, null, null,
            now.minus(Duration.ofHours(16)), now.plus(Duration.ofDays(29)), now.plus(Duration.ofDays(55)),
            List.of("phc-pharmacy", "large-print", "bilingual"),
            List.of(skills.get("product-design"), skills.get("accessibility-wcag"), skills.get("technical-writing")),
            3
        );

        saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("software-systems"),
            "municipal-rfp-clarity-linter-draft",
            "Municipal Tender Boilerplate & MSME Clarity Linter",
            "Flag contradictory EMD/earnest-money clauses and dense legal jargon in municipal draft tenders so small local co-ops can actually bid.",
            "Local trades and small software shops skip urban local body tenders because templates copy irrelevant heavy-civil bonding clauses.",
            "Transparent deterministic rule set flagging unclear clauses before tender release.",
            "Deterministic ruleset only; explain every flagged phrase inline.",
            "Rule schema, editor preview UI, and annotated municipal tender fixtures.",
            "Draft under internal review.",
            "INTERMEDIATE", "TEAM", "DRAFT", false, 4,
            null, null, null,
            now.plus(Duration.ofDays(5)), now.plus(Duration.ofDays(30)), now.plus(Duration.ofDays(75)),
            List.of("msme-tenders", "plain-language"),
            List.of(skills.get("java"), skills.get("technical-writing")),
            0
        );

        saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("sustainability"),
            "canal-seepage-loss-balance-notebook",
            "Unlined Canal Seepage Loss Balance Notebook",
            "Track seasonal upstream and downstream canal flow deltas across 65 km of distributary channels to target lining repairs.",
            "Water user associations need clear seepage-loss estimates before prioritizing annual concrete lining budgets.",
            "Reproducible Python/SQL water-balance workbook with weir rating curves.",
            "Transparent calculations matching CWC gauging tables.",
            "Workbook, sample gauge CSVs, and annual repair ranking table.",
            "Draft brief.",
            "INTERMEDIATE", "SOLO", "DRAFT", false, 1,
            null, null, null,
            now.plus(Duration.ofDays(7)), now.plus(Duration.ofDays(36)), now.plus(Duration.ofDays(78)),
            List.of("irrigation", "cwc-water-balance"),
            List.of(skills.get("python"), skills.get("data-analysis")),
            0
        );

        // 6. Rich Application Triage Funnel on ch1 & ch5 clarification demo for Maya
        saveApplication(ch1.getId(), b3.getId(), "SUBMITTED",
            "Built watershed hydrology sync scripts and can design idempotent batch merge benchmarks.",
            "4 years Python/PostgreSQL telemetry pipelines", "Conflict-merge load test suite", "18 hrs/wk", null);
        saveApplication(ch1.getId(), b4.getId(), "SUBMITTED",
            "Can test offline browser synchronization behavior on constrained Android field hardware.",
            "Embedded offline queue design", "Hardware blackout test rig", "12 hrs/wk", null);
        saveApplication(ch1.getId(), b7.getId(), "UNDER_REVIEW",
            "I write plain-language relief camp check-in cards used by volunteer intake teams in Rajasthan and Kerala.",
            "Co-authored bilingual monsoon camp guides", "Volunteer quick-start guide & desk copy", "14 hrs/wk",
            "Can your printed intake cue cards work cleanly when tablets switch between English, Hindi, and Malayalam?");
        saveApplication(ch1.getId(), b5.getId(), "UNDER_REVIEW",
            "Shadowed flood-relief camp check-ins in Chennai and want to streamline the 30-second bed assignment screen.",
            "Civic service design across 4 relief camps", "Mobile-first intake layout & field observation check", "12 hrs/wk",
            "Are volunteers using landscape tablets or shared Android phones at the intake desk?");
        saveApplication(ch1.getId(), b8.getId(), "SHORTLISTED",
            "Built PostgreSQL upsert queues and want to help benchmark sync latency under 500 queued check-ins.",
            "Municipal SQL pipeline performance tuning", "IndexedDB-to-Postgres merge benchmark", "10 hrs/wk", null);
        saveApplication(ch2.getId(), b3.getId(), "REJECTED",
            "Happy to help graph turbidity spikes once the first hardware prototypes start recording field CSVs.",
            "Turbidity regression analysis", "Calibration spreadsheet", "12 hrs/wk", null);
        saveApplication(ch1.getId(), orgLeadCold.getId(), "REJECTED",
            "Interested in testing offline QR ration slips with the tablet intake screen.",
            "Co-op scanner integration", "Scanner compatibility check", "6 hrs/wk", null);

        saveApplication(ch5.getId(), b1.getId(), "UNDER_REVIEW",
            "Have built anonymized municipal CSV sanitizers in Java/PostgreSQL that strip owner contact fields before persistence.",
            "Led 2 urban local body permit reporting integrations", "Java stream sanitizer & stage latency SQL view", "10 hrs/wk",
            "How would your CSV ingest pipeline detect custom municipal column aliases containing applicant plot numbers?");

        // Accepted applications for Workspace 1 (ch1)
        saveApplication(ch1.getId(), b1.getId(), "ACCEPTED", "Leading backend sync architecture and team coordination.", "Java/PostgreSQL civic systems", "Sync API & offline ledger", "24 hrs/wk", null);
        saveApplication(ch1.getId(), b2.getId(), "ACCEPTED", "Building keyboard-accessible relief shelter intake forms.", "WCAG 2.2 civic forms", "Offline UI & contrast checks", "20 hrs/wk", null);
        saveApplication(ch1.getId(), b6.getId(), "ACCEPTED", "Reviewing shift-key IndexedDB encryption and export sanitization.", "AppSec & browser threat modeling", "Security review & CSV escaping", "15 hrs/wk", null);

        // 7. Three Active Multi-Stage Workspaces!
        Team team1 = new Team(UUID.randomUUID(), ch1.getId(), "Kochi Relief Camp Crew",
            "Building conflict-safe offline tablet intake and zero-leak CSV sync for monsoon relief camps.", b1.getId(), 5, "SYN-CIVIC01");
        teamRepository.save(team1);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b1.getId(), "TEAM_LEAD", "Sync API & Team Coordination"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b2.getId(), "CONTRIBUTOR", "Accessible Offline Intake UI"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b6.getId(), "CONTRIBUTOR", "Threat Modeling & Encryption"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), orgLeadEdu.getId(), "MENTOR", "Field Usability Advisor"));

        Workspace ws1 = new Workspace(UUID.randomUUID(), ch1.getId(), team1.getId(), "Kochi Relief Camp Crew Workspace");
        workspaceRepository.save(ws1);
        assignmentRepository.save(new EvaluatorAssignment(UUID.randomUUID(), ch1.getId(), ws1.getId(), orgLeadHousing.getId(), orgLeadHousing.getId()));

        Milestone m1 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 1: Offline Envelope & Threat Boundary",
            "Lock event schema and shared-tablet encryption model before UI buildout.", now.plus(Duration.ofDays(7)), 0, b1.getId());
        m1.setStatus("COMPLETED");
        Milestone m2 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 2: Accessible Intake Desk & Sync",
            "Deliver WCAG 2.2 AA form and conflict-safe batch reconciliation.", now.plus(Duration.ofDays(21)), 1, b1.getId());
        m2.setStatus("IN_PROGRESS");
        Milestone m3 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 3: Camp Drill Load & CSV Audit",
            "Replay 500 concurrent intake records on throttled 2G/3G profiles.", now.plus(Duration.ofDays(38)), 2, b1.getId());
        milestoneRepository.saveAll(List.of(m1, m2, m3));

        Task t1 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Finalize idempotent check-in JSON envelope",
            "Include per-tablet sequence IDs so duplicate reconnect retries never create ghost beds.", "HIGH", b1.getId(), now.minus(Duration.ofDays(2)), List.of("backend", "sync"), b1.getId());
        t1.setStatus("DONE");
        Task t2 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Verify shared-tablet shift key wipe on sign-out",
            "Confirm IndexedDB ciphertext becomes unreadable immediately after volunteer shift lock.", "URGENT", b6.getId(), now.minus(Duration.ofDays(1)), List.of("security"), b6.getId());
        t2.setStatus("DONE");
        Task t3 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Add keyboard shortcuts & pending-sync counter badge",
            "Volunteers under school classroom lighting need high-contrast queued record count.", "HIGH", b2.getId(), now.plus(Duration.ofDays(6)), List.of("frontend", "a11y"), b2.getId());
        t3.setStatus("IN_PROGRESS");
        Task t4 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Test bed-allocation race handling on concurrent sync",
            "Merge two relief camps assigning cots offline simultaneously without dropping notes.", "HIGH", b1.getId(), now.plus(Duration.ofDays(9)), List.of("backend"), b1.getId());
        t4.setStatus("IN_REVIEW");
        Task t5 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Print 1-page laminated camp desk cheat sheet",
            "Check readable font size and offline recovery instructions at shift desk.", "MEDIUM", b2.getId(), now.plus(Duration.ofDays(12)), List.of("docs"), b1.getId());
        t5.setStatus("TODO");
        Task t6 = new Task(UUID.randomUUID(), ws1.getId(), m3.getId(), "Sanitize taluk CSV export against formula prefixes",
            "Escape =/+/-/@ prefixes cleanly before LibreOffice Calc or Excel import.", "MEDIUM", b6.getId(), now.plus(Duration.ofDays(20)), List.of("security", "export"), b6.getId());
        t6.setStatus("BLOCKED");
        taskRepository.saveAll(List.of(t1, t2, t3, t4, t5, t6));

        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b1.getId(), null,
            "Wrapped up the batch merge tests this morning. @arjun-deshmukh can we simplify the offline badge wording so shift leads don't wonder if rows are lost?"));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b2.getId(), null,
            "Updated it @maya-krishnan: now reads '12 queued locally on tablet' with 4.5:1+ contrast and full keyboard shortcut hints."));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), t3.getId(), b6.getId(), null,
            "Checked shift-key teardown under Chrome DevTools: IndexedDB wrapper keys wipe cleanly on volunteer timeout or manual lock."));

        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "Kochi Monsoon Relief Camp Drill Timing Log (Feb 2026)", null, null,
            "Field notes from three school camp flood drills showing where volunteers got stuck typing family counts.", "INTERVIEW",
            List.of("field-research", "intake"), "Keep average check-in screen under 40 seconds with keyboard Tab flow.", b2.getId()));
        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "OWASP HTML5 Local Storage & Client Crypto Guidelines", "https://cheatsheetseries.owasp.org", null,
            "Security constraints for wrapping temporary shift data in browser IndexedDB on shared tablets.", "STANDARD",
            List.of("security", "indexeddb"), "Informed ADR-002 key rotation across shift turnovers.", b6.getId()));

        UUID dec1Id = UUID.randomUUID();
        UUID dec2Id = UUID.randomUUID();
        DecisionRecord dec2 = new DecisionRecord(dec2Id, ws1.getId(),
            "ADR-002: Wrap Offline Queue in Shift-Scoped WebCrypto IndexedDB",
            "Shared Android camp tablets stay powered on across back-to-back volunteer shifts.",
            "Encrypt queued camp check-in payloads using WebCrypto AES-GCM derived per volunteer shift token, wiping the key in memory on shift sign-out.",
            "Plain IndexedDB rows vs shift-scoped WebCrypto AES-GCM wrapper.",
            "Requires only ~25 lines of WebCrypto helper code while closing cross-shift PII inspection risk.",
            "ACCEPTED", b6.getId());
        decisionRepository.saveAndFlush(dec2);

        DecisionRecord dec1 = new DecisionRecord(dec1Id, ws1.getId(),
            "ADR-001: Client Offline Persistence Format",
            "Camp tablets go offline for up to 12 hours during monsoon fibre cuts.",
            "Initial spike stored JSON arrays in window.localStorage.",
            "IndexedDB transaction store vs localStorage JSON strings.",
            "localStorage 5 MB cap and synchronous serialization cause UI stutters beyond 150 queued families.",
            "ACCEPTED", b1.getId());
        dec1.markSupersededBy(dec2Id);
        decisionRepository.saveAndFlush(dec1);

        Submission ws1Sub1 = new Submission(UUID.randomUUID(), ws1.getId(), ch1.getId(), 1, b1.getId(),
            "Release v1: Sync Engine & Offline Intake Alpha",
            "Initial prototype with offline IndexedDB queue, Spring merge controller, and taluk CSV export.",
            null, null,
            "REVISION_REQUESTED", false, null);
        ws1Sub1.setFinalOutcome("NEEDS_REVISION");
        ws1Sub1.setFinalDecisionNote("Add automated test proving expired volunteer keys wipe queued shift data cleanly.");
        submissionRepository.save(ws1Sub1);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub1.getId(), "PROTOTYPE", "Intake v1 Build", "Alpha build & sync API", null, null));

        Submission ws1Sub2 = new Submission(UUID.randomUUID(), ws1.getId(), ch1.getId(), 2, b1.getId(),
            "Release v2: WebCrypto Shift Wipe & CSV Sanitizer",
            "Addressed v1 revision request: added WebCrypto AES-GCM per-shift teardown unit tests, voiceover shortcut verification, and CSV formula escaping.",
            null, null,
            "RESUBMITTED", false, null);
        submissionRepository.save(ws1Sub2);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub2.getId(), "REPOSITORY", "Signed Git Release v2", "Includes conflict merge & key wipe suite", null, null));

        // Workspace 2 (ch4 Bus Stop Shade Map): FINALIZED + ACCEPTED
        saveApplication(ch4.getId(), b3.getId(), "ACCEPTED", "Familiar with ward tree-census CSVs and GTFS spatial joins.", "Transit GIS pipelines", "Priority index & GeoJSON export", "18 hrs/wk", null);
        saveApplication(ch4.getId(), b8.getId(), "ACCEPTED", "Can optimize PostgreSQL stop-to-canopy buffer queries.", "PostGIS joins & benchmarks", "SQL exposure index", "10 hrs/wk", null);
        Team team2 = new Team(UUID.randomUUID(), ch4.getId(), "Bengaluru Shade Mapping",
            "Inspectable tree-shade priority scores for high-heat concrete bus bays.", b3.getId(), 3, "SYN-HEAT04");
        teamRepository.save(team2);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b3.getId(), "TEAM_LEAD", "Hydrology & GIS Priority Scoring"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b8.getId(), "CONTRIBUTOR", "PostgreSQL Spatial Joins"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b1.getId(), "CONTRIBUTOR", "API & Ward Export Review"));

        Workspace ws2 = new Workspace(UUID.randomUUID(), ch4.getId(), team2.getId(), "Bengaluru Shade Mapping Workspace");
        workspaceRepository.save(ws2);
        assignmentRepository.save(new EvaluatorAssignment(UUID.randomUUID(), ch4.getId(), ws2.getId(), orgLeadTransit.getId(), orgLeadTransit.getId()));

        Milestone ws2m1 = new Milestone(UUID.randomUUID(), ws2.getId(), "GTFS & Ward Tree Census Validation",
            "Cross-check shade scores against May 40°C+ transit boarding stops.", now.minus(Duration.ofDays(3)), 0, b3.getId());
        ws2m1.setStatus("COMPLETED");
        milestoneRepository.save(ws2m1);
        Task ws2t1 = new Task(UUID.randomUUID(), ws2.getId(), ws2m1.getId(), "Publish explainable weight notebook & GeoJSON",
            "Verify every ward engineer and citizen group can adjust shade/elderly weights cleanly.", "HIGH", b3.getId(), now.minus(Duration.ofDays(2)), List.of("gis", "open-data"), b3.getId());
        ws2t1.setStatus("DONE");
        taskRepository.save(ws2t1);

        Submission ws2Sub = new Submission(UUID.randomUUID(), ws2.getId(), ch4.getId(), 1, b3.getId(),
            "Stop Shade Deficit Ranking v1",
            "Completed reproducible Python + PostgreSQL script scoring 1,140 municipal bus stops against street-tree canopy buffers and summer boarding volumes.",
            null, null,
            "FINALIZED", false, null);
        ws2Sub.setFinalOutcome("ACCEPTED");
        ws2Sub.setFinalDecisionNote("Verified against summer ridership counts and approved by BBMP Tree Cell & Transit planners; ready for public registry publication.");
        ws2Sub.setFinalizedBy(orgLeadTransit.getId());
        ws2Sub.setFinalizedAt(now.minus(Duration.ofDays(1)));
        submissionRepository.save(ws2Sub);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws2Sub.getId(), "REPORT", "Methodology & GeoJSON Export", "1,140 scored transit stops", null, null));

        List<EvaluationCriterion> ch4Criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch4.getId());
        Evaluation ws2Eval = new Evaluation(UUID.randomUUID(), ws2Sub.getId(), orgLeadTransit.getId(), new BigDecimal("93.25"),
            "Clear non-opaque weighting formula; civic tree-planting teams already used top 40 priority stops for monsoon planting.", true, "ACCEPT");
        evaluationRepository.save(ws2Eval);
        for (EvaluationCriterion c : ch4Criteria) {
            scoreRepository.save(new EvaluationScore(UUID.randomUUID(), ws2Eval.getId(), c.getId(), 9, "Verified directly against summer GTFS boards."));
        }

        // Workspace 3 (ch9 Village Milk Chiller Logger): Active hardware workspace
        saveApplication(ch9.getId(), b4.getId(), "ACCEPTED", "Designed DS18B20 temperature loggers with local buzzer relays.", "Embedded sensors & KiCad", "Firmware & wiring guide", "22 hrs/wk", null);
        saveApplication(ch9.getId(), b5.getId(), "ACCEPTED", "Can design laminated co-op alarm-check cards in Punjabi and Hindi.", "Service documentation", "Setup card & UI labels", "12 hrs/wk", null);
        Team team3 = new Team(UUID.randomUUID(), ch9.getId(), "Punjab Chiller Bench",
            "Building a ₹2,000 milk chiller alarm logger with zero cloud lock-in.", b4.getId(), 3, "SYN-COOL09");
        teamRepository.save(team3);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b4.getId(), "TEAM_LEAD", "ESP32 Firmware & Sensor Probe"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b5.getId(), "CONTRIBUTOR", "Co-op Hallway Setup Guide"));

        Workspace ws3 = new Workspace(UUID.randomUUID(), ch9.getId(), team3.getId(), "Punjab Chiller Bench Workspace");
        workspaceRepository.save(ws3);
        Milestone ws3m1 = new Milestone(UUID.randomUUID(), ws3.getId(), "Dual-Probe Breadboard & Hysteresis Alarm",
            "Prevent false buzzer alarms during normal 20-minute defrost cycles.", now.plus(Duration.ofDays(12)), 0, b4.getId());
        ws3m1.setStatus("IN_PROGRESS");
        milestoneRepository.save(ws3m1);
        Task ws3t1 = new Task(UUID.randomUUID(), ws3.getId(), ws3m1.getId(), "Add 30-minute defrost hysteresis window before buzzer trigger",
            "Verified normal defrost cycle hits 9°C for ~18 minutes twice daily.", "HIGH", b4.getId(), now.plus(Duration.ofDays(5)), List.of("firmware"), b4.getId());
        ws3t1.setStatus("IN_PROGRESS");
        Task ws3t2 = new Task(UUID.randomUUID(), ws3.getId(), ws3m1.getId(), "Draft 1-page chiller room troubleshooting poster",
            "Include phone number tree and silence-switch reset instructions.", "MEDIUM", b5.getId(), now.plus(Duration.ofDays(9)), List.of("docs"), b4.getId());
        ws3t2.setStatus("TODO");
        taskRepository.saveAll(List.of(ws3t1, ws3t2));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws3.getId(), null, b4.getId(), null,
            "Bench capture from Chiller #2 shows normal defrost peaks at 9.2°C for 17 minutes, so 30-minute threshold eliminates nuisance alarms."));

        // 8. Moderation Reports & Notifications in interactive Dev mode
        if (interactiveDevMode) {
            Report openReport = new Report(
                UUID.randomUUID(), b3.getId(), "CHALLENGE", ch7.getId(),
                "Verify volunteer mobile numbers remain hidden between clinics",
                "Please confirm coordinator roster exports do not distribute volunteer personal phone digits in shared PDFs."
            );
            Report appealedReport = new Report(
                UUID.randomUUID(), b6.getId(), "CHALLENGE", ch2.getId(),
                "LoRaWAN IN865 duty-cycle frequency region clarification",
                "Clarify 865-867 MHz IN865 sub-band channels so hardware builders don't transmit on unlicensed ISM bands."
            );
            appealedReport.appeal("Added explicit IN865 (865-867 MHz) LoRaWAN India channel note in engineering deliverables.");
            reportRepository.saveAll(List.of(openReport, appealedReport));

            notificationRepository.save(new Notification(
                UUID.randomUUID(), b1.getId(), "WORKSPACE_ACTIVITY",
                "Release v2 submitted for evaluation",
                "Kochi Relief Camp Crew submitted Release v2 against Monsoon Relief Shelter Intake.",
                "/workspaces/" + ws1.getId() + "?tab=evaluation",
                Map.of("workspaceId", ws1.getId().toString())
            ));
            notificationRepository.save(new Notification(
                UUID.randomUUID(), b1.getId(), "APPLICATIONS",
                "Clarification requested on Coastal Building Plan SLA Analyzer",
                "Meera Nair asked about custom municipal column aliases in your CSV sanitizer proposal.",
                "/applications",
                Map.of("challengeId", ch5.getId().toString())
            ));
            notificationRepository.save(new Notification(
                UUID.randomUUID(), b2.getId(), "WORKSPACE_ACTIVITY",
                "Maya Krishnan mentioned you",
                "Can we simplify the offline badge wording so shift leads don't wonder if rows are lost?",
                "/workspaces/" + ws1.getId() + "?tab=discussion",
                Map.of("workspaceId", ws1.getId().toString())
            ));

            if (admin != null) {
                auditService.recordWithActor(
                    admin.getId(), admin.getNormalizedEmail(), "DEV_SEED_INITIALIZED", "SYSTEM", null,
                    Map.of("profile", "dev", "challenges", 24, "solutions", 6)
                );
            }
        } else {
            auditService.recordWithActor(
                null, "system@synergia-showcase.invalid", "SHOWCASE_CATALOG_INITIALIZED", "SYSTEM", null,
                Map.of("profile", "showcase", "challenges", 24, "solutions", 6)
            );
        }

        log.info("SYNERGIA catalog dataset initialized cleanly (interactiveDevMode={}).", interactiveDevMode);
        return true;
    }

    private String emailFor(boolean interactiveDevMode, String devEmail, String showcasePrefix) {
        return interactiveDevMode ? devEmail : (showcasePrefix + "@synergia-showcase.invalid");
    }

    private String generateUnloginableShowcaseHash() {
        byte[] randomSecret = new byte[48];
        RANDOM.nextBytes(randomSecret);
        return passwordEncoder.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(randomSecret));
    }

    private User saveUser(
        String email,
        String role,
        String preferredUsername,
        String displayName,
        String headline,
        String biography,
        String location,
        String timezone,
        String linkLabel,
        String linkUrl,
        String availability,
        int weeklyHours,
        String experienceLevel,
        String passwordHash,
        List<String> preferredRoles,
        List<String> interests,
        List<SkillSeed> userSkills
    ) {
        String finalEmail = email.toLowerCase();
        if (userRepository.existsByNormalizedEmail(finalEmail)) {
            finalEmail = UUID.randomUUID().toString().substring(0, 8) + "+" + finalEmail;
        }
        String username = ensureUniqueUsername(preferredUsername);

        UUID id = UUID.randomUUID();
        User u = new User(id, finalEmail, finalEmail, passwordHash, role);
        u.setEmailVerified(true);
        u = userRepository.save(u);

        UserProfile p = new UserProfile(u, username, displayName);
        p.setHeadline(headline);
        p.setBiography(biography);
        p.setLocation(location);
        p.setTimezone(timezone);
        p.setAvailability(availability);
        p.setWeeklyHours(weeklyHours);
        p.setExperienceLevel(experienceLevel);
        p.setPreferredRoles(preferredRoles);
        p.setPortfolioLinks(
            linkLabel != null && linkUrl != null ? List.of(new PortfolioLink(linkLabel, linkUrl)) : List.of()
        );
        p.setVisibility("PUBLIC");
        profileRepository.save(p);

        for (String interest : interests) {
            userInterestRepository.save(new UserInterest(id, interest));
        }
        for (SkillSeed ss : userSkills) {
            if (ss != null && ss.skill() != null) {
                userSkillRepository.save(new UserSkill(UUID.randomUUID(), u, ss.skill(), ss.proficiency(), ss.years(), ss.note()));
            }
        }
        return u;
    }

    private Organization saveOrg(
        String name, String preferredSlug, String desc, String orgType, String website, String verStatus, User owner
    ) {
        String slug = ensureUniqueOrgSlug(preferredSlug);
        UUID id = UUID.randomUUID();
        Organization org = new Organization(id, name, slug, desc, orgType, website, null, "PUBLIC", owner.getId());
        org.setVerificationStatus(verStatus);
        organizationRepository.save(org);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), id, owner.getId(), "OWNER"));
        return org;
    }

    private Challenge saveChallenge(
        UUID orgId, UUID creatorId, ChallengeCategory category, String preferredSlug, String title, String summary,
        String problemStatement, String desiredOutcome, String constraints, String deliverables, String eligibility,
        String difficulty, String participationMode, String status, boolean blindEval, int maxTeamSize,
        String rewardDesc, String rewardCurrency, Long rewardMinor,
        Instant opens, Instant closes, Instant due,
        List<String> tags, List<Skill> reqSkills, int popularity
    ) {
        String slug = ensureUniqueChallengeSlug(preferredSlug);
        UUID id = UUID.randomUUID();
        Challenge ch = new Challenge(id, slug, orgId, creatorId, category, title, summary, problemStatement, desiredOutcome, deliverables);
        ch.setBackgroundContext(FIELD_CONTEXT_BY_SLUG.get(preferredSlug));
        ch.setConstraintsText(constraints);
        ch.setEligibilityRequirements(eligibility);
        ch.setDifficulty(difficulty);
        ch.setParticipationMode(participationMode);
        ch.setStatus(status);
        ch.setBlindEvaluation(blindEval);
        ch.setMaxTeamSize(maxTeamSize);
        ch.setMaxParticipants(30);
        ch.setRewardDescription(rewardDesc);
        ch.setRewardCurrency(rewardCurrency);
        ch.setRewardAmountMinor(rewardMinor);
        if (rewardDesc != null) {
            ch.setRewardTerms("Grant stipends are arranged directly off-platform by the sponsoring organization upon evaluation acceptance; SYNERGIA handles zero payouts or escrow.");
        }
        ch.setApplicationOpensAt(opens);
        ch.setApplicationClosesAt(closes);
        ch.setDueAt(due);
        if ("PUBLISHED".equals(status) || "CLOSED".equals(status)) {
            ch.setPublishedAt(opens != null ? opens : Instant.now());
        }
        if ("CLOSED".equals(status)) {
            ch.setClosedAt(due);
        }
        ch.incrementPopularity(popularity);
        challengeRepository.save(ch);

        tags.forEach(t -> tagRepository.save(new ChallengeTag(id, t)));
        reqSkills.stream().filter(Objects::nonNull).forEach(s ->
            reqSkillRepository.save(new ChallengeRequiredSkill(UUID.randomUUID(), id, s, "REQUIRED")));

        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Field Fit & Operational Safety",
            "Solves practical operator workflow bottlenecks under stated hardware/bandwidth limits.", 10, 40, 0));
        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Engineering Quality & Data Boundaries",
            "Verified tests, error handling, and clean PII/security hygiene.", 10, 35, 1));
        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Documentation & Handoff Readiness",
            "Reproducible local deployment guide, tests, and operator notes.", 10, 25, 2));
        return ch;
    }

    private void saveApplication(
        UUID challengeId, UUID applicantId, String status, String motivation,
        String exp, String contrib, String avail, String clarPrompt
    ) {
        UUID id = UUID.randomUUID();
        ChallengeApplication app = new ChallengeApplication(
            id, challengeId, applicantId, motivation, exp, contrib, avail, List.of(), null, status
        );
        if (clarPrompt != null) {
            app.setClarificationPrompt(clarPrompt);
        }
        applicationRepository.save(app);
        appEventRepository.save(new ApplicationEvent(UUID.randomUUID(), id, applicantId, "APPLICATION_SUBMITTED", null, status, null));
    }

    private void seedCompletedSolution(
        Challenge ch, String teamName, User lead, User contributor, User publisher,
        String solTitle, String outcomeSummary, String validationNotes, String lessonsLearned, String futureWork,
        String demoUrl, String verStatus, List<MetricSeed> metrics, Instant publishedAt
    ) {
        Team team = new Team(
            UUID.randomUUID(), ch.getId(), teamName,
            "Completed verified delivery for " + ch.getTitle(),
            lead.getId(), ch.getMaxTeamSize(),
            "SYN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()
        );
        teamRepository.save(team);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), lead.getId(), "TEAM_LEAD", "Architecture & Implementation"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), contributor.getId(), "CONTRIBUTOR", "Field Testing & Verification"));

        Workspace ws = new Workspace(UUID.randomUUID(), ch.getId(), team.getId(), teamName + " Workspace");
        ws.setStatus("COMPLETED");
        workspaceRepository.save(ws);

        Milestone ms1 = new Milestone(UUID.randomUUID(), ws.getId(), "Field Pilot & Rubric Verification",
            "Pilot measurements verified.", publishedAt.minus(Duration.ofDays(5)), 0, lead.getId());
        ms1.setStatus("COMPLETED");
        milestoneRepository.save(ms1);

        Task tDone = new Task(UUID.randomUUID(), ws.getId(), ms1.getId(), "Publish pilot verification measurements",
            "Submitted benchmark dataset and documentation to challenge reviewers.", "HIGH", lead.getId(),
            publishedAt.minus(Duration.ofDays(6)), List.of("pilot"), lead.getId());
        tDone.setStatus("DONE");
        taskRepository.save(tDone);

        Submission sub = new Submission(
            UUID.randomUUID(), ws.getId(), ch.getId(), 1, lead.getId(),
            solTitle + " — Final Release", outcomeSummary, demoUrl, demoUrl != null ? demoUrl + "/repo" : null,
            "FINALIZED", false, null
        );
        sub.setFinalOutcome("ACCEPTED");
        sub.setFinalDecisionNote("Accepted cleanly against all three weighted rubric criteria.");
        sub.setFinalizedBy(publisher.getId());
        sub.setFinalizedAt(publishedAt);
        submissionRepository.save(sub);
        submissionItemRepository.save(new SubmissionItem(
            UUID.randomUUID(), sub.getId(), "PROTOTYPE", "Deliverable Repository & Validation Report",
            "Final verified package", demoUrl, null
        ));

        List<EvaluationCriterion> criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch.getId());
        Evaluation eval = new Evaluation(
            UUID.randomUUID(), sub.getId(), publisher.getId(), new BigDecimal("92.50"),
            "Thorough testing against stated field constraints with realistic baseline proof.", true, "ACCEPT"
        );
        evaluationRepository.save(eval);
        for (EvaluationCriterion c : criteria) {
            scoreRepository.save(new EvaluationScore(UUID.randomUUID(), eval.getId(), c.getId(), 9, "Meets acceptance threshold cleanly."));
        }

        String solSlug = ensureUniqueSolutionSlug(ch.getSlug() + "-solution");
        Solution sol = new Solution(
            UUID.randomUUID(), solSlug, ch.getId(), team.getId(), ws.getId(), sub.getId(),
            solTitle, outcomeSummary, validationNotes, lessonsLearned, futureWork,
            demoUrl, "PUBLIC", verStatus, false, lead.getId()
        );
        sol.confirmByPublisher(publisher.getId(), verStatus);
        solutionRepository.save(sol);

        for (MetricSeed ms : metrics) {
            ImpactMetric im = new ImpactMetric(
                UUID.randomUUID(), sol.getId(), ms.name(), ms.value(), ms.unit(),
                ms.baseline(), ms.method(), ms.evidenceUrl(), ms.status()
            );
            if ("PUBLISHER_CONFIRMED".equals(ms.status()) || "PLATFORM_VERIFIED".equals(ms.status())) {
                im.updateVerification(ms.status(), publisher.getId());
            }
            impactMetricRepository.save(im);
        }

        ContributionRecord cr1 = new ContributionRecord(
            UUID.randomUUID(), lead.getId(), ws.getId(), ch.getId(),
            "ACCEPTED_DELIVERABLE", solTitle, "Architecture and deliverable package lead", demoUrl, "PUBLISHER_CONFIRMED"
        );
        cr1.verify("PUBLISHER_CONFIRMED", publisher.getId());
        ContributionRecord cr2 = new ContributionRecord(
            UUID.randomUUID(), contributor.getId(), ws.getId(), ch.getId(),
            "ACCEPTED_DELIVERABLE", solTitle, "Field measurements and test evidence verification", demoUrl, "PUBLISHER_CONFIRMED"
        );
        cr2.verify("PUBLISHER_CONFIRMED", publisher.getId());
        contributionRepository.saveAll(List.of(cr1, cr2));
    }

    private String ensureUniqueUsername(String base) {
        if (!profileRepository.existsByUsername(base)) {
            return base;
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 5);
    }

    private String ensureUniqueOrgSlug(String base) {
        if (!organizationRepository.existsBySlug(base)) {
            return base;
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 5);
    }

    private String ensureUniqueChallengeSlug(String base) {
        if (!challengeRepository.existsBySlug(base)) {
            return base;
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 5);
    }

    private String ensureUniqueSolutionSlug(String base) {
        if (solutionRepository.findBySlug(base).isEmpty()) {
            return base;
        }
        return base + "-" + UUID.randomUUID().toString().substring(0, 5);
    }
}
