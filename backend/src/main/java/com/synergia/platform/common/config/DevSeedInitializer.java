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
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
@ConditionalOnProperty(name = "synergia.seed.enabled", havingValue = "true")
public class DevSeedInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevSeedInitializer.class);
    public static final String DEV_PASSWORD = "SynergiaDev2026!";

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

    public DevSeedInitializer(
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

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            return;
        }
        log.info("Seeding local development dataset for SYNERGIA (dev profile only)...");

        String hash = passwordEncoder.encode(DEV_PASSWORD);
        Map<String, Skill> skills = skillRepository.findAll().stream()
            .collect(java.util.stream.Collectors.toMap(Skill::getSlug, s -> s));
        Map<String, ChallengeCategory> cats = categoryRepository.findAll().stream()
            .collect(java.util.stream.Collectors.toMap(ChallengeCategory::getSlug, c -> c));

        // 1. Seed Users (Platform Admin, Moderator, Org Publishers, 8 Builders)
        User admin = saveUser("admin@synergia.local", "PLATFORM_ADMIN", "platform-admin", "Nadia Vance",
            "Platform Reliability & Governance Lead", "AVAILABLE", 20, "PRINCIPAL", hash,
            List.of("Architecture", "Security"), List.of("software-systems", "public-services"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("security-appsec")));

        User mod = saveUser("mod@synergia.local", "MODERATOR", "trust-moderator", "David Chen",
            "Trust, Safety & Challenge Quality Reviewer", "AVAILABLE", 25, "SENIOR", hash,
            List.of("Review", "Research"), List.of("accessibility", "public-services"),
            List.of(skills.get("accessibility-wcag"), skills.get("ux-research"), skills.get("technical-writing")));

        User orgLead1 = saveUser("civic@synergia.local", "USER", "elena-civic", "Elena Rostova",
            "Director of Digital Public Works at CivicGrid Commons", "AVAILABLE", 15, "SENIOR", hash,
            List.of("Product Lead", "Evaluator"), List.of("software-systems", "public-services"),
            List.of(skills.get("product-design"), skills.get("postgresql"), skills.get("accessibility-wcag")));

        User orgLead2 = saveUser("verdant@synergia.local", "USER", "marcus-verdant", "Marcus Okafor",
            "Hardware & Watershed Telemetry Lead", "AVAILABLE", 20, "PRINCIPAL", hash,
            List.of("Hardware Lead", "Evaluator"), List.of("sustainability", "hardware-iot"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")));

        User orgLead3 = saveUser("edu@synergia.local", "USER", "priya-northbridge", "Dr. Priya Nair",
            "Dean of Open Curriculum Engineering", "LIMITED", 10, "PRINCIPAL", hash,
            List.of("Curriculum Lead", "Mentor"), List.of("education", "accessibility"),
            List.of(skills.get("ux-research"), skills.get("accessibility-wcag"), skills.get("technical-writing")));

        User b1 = saveUser("maya@synergia.local", "USER", "maya-lin", "Maya Lin",
            "Full-stack systems engineer focused on civic resilience & Java/React", "AVAILABLE", 25, "SENIOR", hash,
            List.of("Team Lead", "Backend Engineer"), List.of("software-systems", "public-services", "sustainability"),
            List.of(skills.get("java"), skills.get("spring-boot"), skills.get("postgresql"), skills.get("react")));

        User b2 = saveUser("arjun@synergia.local", "USER", "arjun-mehta", "Arjun Mehta",
            "Accessibility-first frontend architect & WCAG 2.2 specialist", "AVAILABLE", 20, "SENIOR", hash,
            List.of("Frontend Engineer", "Accessibility Lead"), List.of("accessibility", "education", "software-systems"),
            List.of(skills.get("react"), skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("ux-research")));

        User b3 = saveUser("sofia@synergia.local", "USER", "sofia-alvarez", "Sofia Alvarez",
            "Environmental data analyst and hydrological modeling researcher", "AVAILABLE", 18, "INTERMEDIATE", hash,
            List.of("Data Analyst", "Domain Researcher"), List.of("sustainability", "public-services"),
            List.of(skills.get("python"), skills.get("data-analysis"), skills.get("postgresql"), skills.get("domain-research")));

        User b4 = saveUser("liam@synergia.local", "USER", "liam-kerr", "Liam Kerr",
            "Embedded firmware and low-power LoRaWAN field sensor builder", "AVAILABLE", 22, "SENIOR", hash,
            List.of("Hardware Engineer", "Firmware"), List.of("hardware-iot", "sustainability"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")));

        User b5 = saveUser("hana@synergia.local", "USER", "hana-sato", "Hana Sato",
            "Product designer & service research facilitator", "LIMITED", 12, "INTERMEDIATE", hash,
            List.of("Product Designer", "UX Researcher"), List.of("accessibility", "public-services", "education"),
            List.of(skills.get("product-design"), skills.get("ux-research"), skills.get("technical-writing")));

        User b6 = saveUser("noah@synergia.local", "USER", "noah-oka", "Noah Boateng",
            "AppSec & infrastructure engineer specializing in zero-trust APIs", "AVAILABLE", 15, "SENIOR", hash,
            List.of("Security Reviewer", "DevOps"), List.of("software-systems", "public-services"),
            List.of(skills.get("security-appsec"), skills.get("docker-devops"), skills.get("java")));

        User b7 = saveUser("clara@synergia.local", "USER", "clara-morin", "Clara Morin",
            "Open-education curriculum technologist and technical writer", "AVAILABLE", 16, "INTERMEDIATE", hash,
            List.of("Documentation", "Contributor"), List.of("education", "accessibility"),
            List.of(skills.get("technical-writing"), skills.get("react"), skills.get("domain-research")));

        User b8 = saveUser("tomas@synergia.local", "USER", "tomas-novak", "Tomas Novak",
            "Applied ML & geospatial data pipeline engineer", "LIMITED", 10, "INTERMEDIATE", hash,
            List.of("Data Engineer", "Backend"), List.of("sustainability", "software-systems"),
            List.of(skills.get("python"), skills.get("postgresql"), skills.get("data-analysis")));

        // 2. Organizations (4 distinct sectors)
        Organization civicOrg = saveOrg("CivicGrid Commons", "civicgrid-commons",
            "Nonprofit building open-source digital infrastructure for municipal resilience and emergency response.",
            "NONPROFIT", "https://civicgrid.example.org", "VERIFIED", orgLead1);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), civicOrg.getId(), b6.getId(), "CHALLENGE_MANAGER"));
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), civicOrg.getId(), b1.getId(), "MEMBER"));

        Organization verdantOrg = saveOrg("Verdant Telemetry Labs", "verdant-telemetry",
            "Climate engineering startup deploying low-cost watershed and urban heat sensors with open calibration data.",
            "STARTUP", "https://verdantlabs.example.com", "VERIFIED", orgLead2);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), verdantOrg.getId(), b4.getId(), "CHALLENGE_MANAGER"));

        Organization eduOrg = saveOrg("Northbridge Open Learning", "northbridge-open",
            "University research consortium creating accessible, offline-ready STEM laboratories for rural schools.",
            "UNIVERSITY", "https://northbridge.example.edu", "VERIFIED", orgLead3);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), eduOrg.getId(), b2.getId(), "MEMBER"));

        Organization harborOrg = saveOrg("HarborHealth Collective", "harborhealth-collective",
            "Community clinic network improving multilingual patient intake and preventive screening coordination.",
            "COMMUNITY", "https://harborhealth.example.org", "UNVERIFIED", b5);

        // 3. Challenges (11 realistic challenges across all 6 categories & statuses)
        Instant now = Instant.now();
        Challenge ch1 = saveChallenge(
            civicOrg.getId(), orgLead1.getId(), cats.get("public-services"),
            "offline-first-shelter-intake-ledger",
            "Offline-First Emergency Shelter Intake & Resource Ledger",
            "Build a resilient, low-bandwidth shelter check-in tool that syncs cleanly across municipal hubs when connectivity drops.",
            "During grid outages, community shelters revert to paper clipboards, causing supply mismatches and delayed family reunification. Municipalities need a browser-based local-first ledger with conflict-safe sync and strict privacy controls.",
            "A deployable web prototype demonstrating conflict-free check-in syncing, role-based access, and instant supply inventory exports.",
            "Must operate on 2G/offline browsers, store zero unencrypted PII in public caches, and export CSV/JSON summaries.",
            "Working web client, PostgreSQL sync API spec, conflict resolution test report, and deployment guide.",
            "Open to teams of 2-5 with backend, frontend, and security expertise.",
            "ADVANCED", "TEAM", "PUBLISHED", true, 5,
            "Civic innovation grant (disbursed externally by CivicGrid Commons upon final review)", "USD", 350000L,
            now.minus(Duration.ofDays(20)), now.plus(Duration.ofDays(18)), now.plus(Duration.ofDays(45)),
            List.of("offline-sync", "civic-tech", "privacy"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("security-appsec")),
            42
        );

        Challenge ch2 = saveChallenge(
            verdantOrg.getId(), orgLead2.getId(), cats.get("hardware-iot"),
            "solar-watershed-turbidity-node",
            "Solar-Powered Watershed Turbidity & Flow Telemetry Node",
            "Design an open-hardware sensor node under $65 BOM that flags storm-runoff spikes over LoRaWAN for 90 days.",
            "Rural watershed cooperatives lack affordable real-time turbidity sensors to catch upstream agricultural sediment surges before municipal intakes clog.",
            "Verified schematic, firmware repository, calibration curve dataset, and 72-hour bench test telemetry log.",
            "BOM cost must stay under $65 at 50-unit volume; IP65 enclosure compatibility; sleep current under 120 uA.",
            "KiCad schematics, C/Python firmware, calibration report, and field enclosure CAD.",
            "Teams or solo hardware engineers welcome.",
            "EXPERT", "EITHER", "PUBLISHED", false, 4,
            "Hardware prototyping stipend and field pilot sponsorship", "USD", 500000L,
            now.minus(Duration.ofDays(14)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(60)),
            List.of("lorawan", "water-quality", "open-hardware"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")),
            37
        );

        Challenge ch3 = saveChallenge(
            eduOrg.getId(), orgLead3.getId(), cats.get("accessibility"),
            "screen-reader-chemistry-diagram-navigator",
            "Keyboard & Screen-Reader Chemistry Equation Explorer",
            "Create an accessible ARIA-compliant interactive explorer for molecular structures and balanced chemical equations.",
            "Blind and low-vision high school students routinely hit inaccessible PNG diagrams in digital chemistry assessments.",
            "WCAG 2.2 AA verified React component library with semantic tree navigation, audio-friendly formula descriptions, and keyboard shortcuts.",
            "Zero external paid screen-reader dependencies; works in Chrome/Firefox with NVDA and VoiceOver.",
            "Interactive explorer component, automated axe-core test suite, and student usability findings.",
            "Ideal for accessibility engineers, educators, and frontend builders.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Academic co-authorship and open-curriculum micro-grant", "USD", 150000L,
            now.minus(Duration.ofDays(10)), now.plus(Duration.ofDays(22)), now.plus(Duration.ofDays(50)),
            List.of("wcag", "stem", "screen-reader"),
            List.of(skills.get("react"), skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("ux-research")),
            33
        );

        Challenge ch4 = saveChallenge(
            verdantOrg.getId(), orgLead2.getId(), cats.get("sustainability"),
            "urban-canopy-heat-island-audit",
            "Neighborhood Heat-Island & Shade Equity Audit Pipeline",
            "Combine open municipal tree inventories and surface temperature bands to prioritize shaded transit stops.",
            "Municipal forestry teams allocate planting budgets uniformly rather than targeting unshaded bus stops used by vulnerable commuters.",
            "Reproducible Python/SQL prioritization index with transparent weighting and interactive neighborhood map export.",
            "Use open public datasets only; every prioritization weight must be inspectable by residents.",
            "Data pipeline scripts, methodology whitepaper, and static neighborhood equity report.",
            "Solo analysts or small data + UX teams.",
            "INTERMEDIATE", "EITHER", "PUBLISHED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(7)), now.plus(Duration.ofDays(30)), now.plus(Duration.ofDays(55)),
            List.of("urban-heat", "open-data", "transit"),
            List.of(skills.get("python"), skills.get("data-analysis"), skills.get("postgresql")),
            29
        );

        Challenge ch5 = saveChallenge(
            civicOrg.getId(), orgLead1.getId(), cats.get("software-systems"),
            "municipal-permit-queue-bottleneck-analyzer",
            "Open Municipal Permit Bottleneck & SLA Diagnostics",
            "Build an auditable analytics dashboard identifying review-stage delays in affordable housing permits.",
            "City planning offices cannot easily isolate whether permit backlogs stem from incomplete applicant packets or inter-department handoff delays.",
            "Schema-validated CSV ingestion pipeline + interactive stage-duration visualization with zero PII exposure.",
            "Must redact personal applicant identifiers on ingestion.",
            "Ingest validator, PostgreSQL aggregation views, and reproducible benchmark dataset.",
            "Open to full-stack and data engineers.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Civic Fellowship recognition + pilot deployment review", "USD", 200000L,
            now.minus(Duration.ofDays(5)), now.plus(Duration.ofDays(28)), now.plus(Duration.ofDays(62)),
            List.of("civic-analytics", "housing", "transparency"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("data-analysis")),
            24
        );

        Challenge ch6 = saveChallenge(
            eduOrg.getId(), orgLead3.getId(), cats.get("education"),
            "bilingual-vocational-lab-checklists",
            "Bilingual Offline Trade-School Lab Assessment Kit",
            "Enable instructors in low-connectivity vocational centers to verify hands-on electrical and plumbing skill sign-offs.",
            "Trade-school instructors lose hours reconciling paper competency sheets across multilingual cohorts.",
            "Printable QR-free checklist workflow with bilingual terminology glossary and cohort progress export.",
            "Must pass 360px mobile usability testing.",
            "Web app bundle, bilingual term pack format, and instructor field guide.",
            "Open to builders, educators, and designers.",
            "BEGINNER", "EITHER", "PUBLISHED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(4)), now.plus(Duration.ofDays(35)), now.plus(Duration.ofDays(70)),
            List.of("vocational", "multilingual", "mobile-first"),
            List.of(skills.get("react"), skills.get("product-design"), skills.get("technical-writing")),
            19
        );

        Challenge ch7 = saveChallenge(
            harborOrg.getId(), b5.getId(), cats.get("public-services"),
            "clinic-interpreters-dispatch-scheduler",
            "Community Clinic Volunteer Interpreter Dispatch Matrix",
            "Match certified medical interpreters to scheduled community clinic blocks without exposing patient records.",
            "Volunteer interpreters miss clinic windows due to fragmented spreadsheet signups and unclear language-pair coverage.",
            "Shift-matching matrix respecting privacy boundaries and automated conflict checks.",
            "Zero patient health information stored in scheduling records.",
            "Scheduling backend, conflict validator tests, and clinic coordinator UI.",
            "Teams of 2-4.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            null, null, null,
            now.minus(Duration.ofDays(3)), now.plus(Duration.ofDays(21)), now.plus(Duration.ofDays(48)),
            List.of("healthcare-ops", "scheduling", "privacy"),
            List.of(skills.get("spring-boot"), skills.get("postgresql"), skills.get("ux-research")),
            21
        );

        // Two completed/closed challenges powering the public Solution Showcase!
        Challenge ch8 = saveChallenge(
            civicOrg.getId(), orgLead1.getId(), cats.get("accessibility"),
            "curb-ramp-audit-companion",
            "Sidewalk Curb-Ramp Accessibility Field Audit Companion",
            "Structured municipal sidewalk slope & tactile-paving inspection workflow for accessibility advocates.",
            "City accessibility teams needed standardized field measurements to prioritize ADA curb-ramp repairs.",
            "Validated field inspection app and open GeoJSON repair priority feed.",
            "Offline capture + WCAG AA inspection UI.",
            "Inspection web app, audit rubric, and municipal export.",
            "Completed cohort.",
            "INTERMEDIATE", "TEAM", "CLOSED", false, 4,
            "Civic Accessibility Grant", "USD", 250000L,
            now.minus(Duration.ofDays(90)), now.minus(Duration.ofDays(60)), now.minus(Duration.ofDays(15)),
            List.of("ada", "civic-infra", "field-audit"),
            List.of(skills.get("react"), skills.get("accessibility-wcag"), skills.get("postgresql")),
            64
        );

        Challenge ch9 = saveChallenge(
            verdantOrg.getId(), orgLead2.getId(), cats.get("sustainability"),
            "cold-chain-vaccine-fridge-watchdog",
            "Rural Clinic Cold-Chain Excursion Alert Firmware",
            "Low-power temperature excursion logger and SMS-free local clinic buzzer/dashboard for rural immunization fridges.",
            "Power brownouts cause undetected vaccine spoilage in off-grid clinics.",
            "Open firmware + clinic telemetry log viewer with calibrated threshold alerts.",
            "Battery autonomy >= 14 days during outage.",
            "Firmware source, calibration data, and alert threshold simulator.",
            "Completed cohort.",
            "ADVANCED", "TEAM", "CLOSED", false, 4,
            "Climate Resilience Prize", "USD", 400000L,
            now.minus(Duration.ofDays(110)), now.minus(Duration.ofDays(80)), now.minus(Duration.ofDays(25)),
            List.of("cold-chain", "iot", "rural-health"),
            List.of(skills.get("embedded-iot"), skills.get("python"), skills.get("docker-devops")),
            58
        );

        // Challenge 10: PENDING_REVIEW for moderation queue demo
        saveChallenge(
            harborOrg.getId(), b5.getId(), cats.get("public-services"),
            "neighborhood-cooling-center-capacity-board",
            "Heatwave Cooling Center Real-Time Capacity Board",
            "Allow city libraries and community halls to broadcast real-time cooling capacity and transit access during heatwaves.",
            "During severe summer heatwaves, residents arrive at full cooling centers without knowing nearby alternatives.",
            "Lightweight capacity update portal and accessible public board.",
            "Must load cleanly under 100 KB on mobile browsers.",
            "Public capacity board, staff update interface, and accessibility verification.",
            "Open to civic builders.",
            "BEGINNER", "EITHER", "PENDING_REVIEW", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(50)),
            List.of("heatwave", "public-safety"),
            List.of(skills.get("react"), skills.get("accessibility-wcag")),
            5
        );

        // Challenge 11: DRAFT for org dashboard demo
        saveChallenge(
            civicOrg.getId(), orgLead1.getId(), cats.get("software-systems"),
            "open-procurement-bid-clarity-linter",
            "Municipal RFP Clarity & Small-Vendor Linter (Draft)",
            "Flag overly restrictive clauses and unexplained jargon in city procurement drafts before publication.",
            "Small local cooperatives rarely bid on municipal contracts due to dense boilerplate requirements.",
            "Draft linter ruleset and readability scorecard.",
            "Must use deterministic transparent rules without black-box scoring.",
            "Rule schema, editor preview UI, and sample RFP corpus.",
            "Drafting in progress.",
            "INTERMEDIATE", "TEAM", "DRAFT", false, 4,
            null, null, null,
            now.plus(Duration.ofDays(5)), now.plus(Duration.ofDays(30)), now.plus(Duration.ofDays(75)),
            List.of("procurement", "plain-language"),
            List.of(skills.get("java"), skills.get("technical-writing")),
            0
        );

        // 4. Active Applications across multiple lifecycle states on ch1 & ch2
        saveApplication(ch1.getId(), b3.getId(), "SUBMITTED",
            "I have built data-syncing field tools for flood response teams and would love to support offline conflict reconciliation.",
            "3 years hydrological & field database tooling", "Schema design and sync verification tests", "18 hrs/wk", null);
        saveApplication(ch1.getId(), b7.getId(), "UNDER_REVIEW",
            "I specialize in operator documentation and training materials for emergency volunteers under high stress.",
            "Led plain-language SOP manuals for 4 municipal agencies", "Operator field playbook & onboarding screens", "14 hrs/wk",
            "Could you clarify how you handle multilingual shelter labels offline?");
        saveApplication(ch1.getId(), b8.getId(), "SHORTLISTED",
            "I build compact PostgreSQL sync pipelines and would like to benchmark conflict-free merge latency.",
            "Geospatial PostgreSQL pipelines", "Backend sync benchmarks", "10 hrs/wk", null);
        saveApplication(ch2.getId(), b3.getId(), "REJECTED",
            "Interested in analyzing turbidity sensor datasets once hardware prototypes produce logs.",
            "Water-quality regression models", "Calibration curve analysis", "12 hrs/wk", null);

        // 5. Active Teams & Workspaces (Workspace 1 on ch1, Workspace 2 on ch8, Workspace 3 on ch9)
        // Accepted apps for Workspace 1
        saveApplication(ch1.getId(), b1.getId(), "ACCEPTED", "Leading backend sync architecture and team coordination.", "Java/PostgreSQL resilience systems", "Sync API & offline ledger", "25 hrs/wk", null);
        saveApplication(ch1.getId(), b2.getId(), "ACCEPTED", "Building accessible offline-capable React intake screens.", "WCAG 2.2 civic UI", "Offline UI & keyboard flows", "20 hrs/wk", null);
        saveApplication(ch1.getId(), b6.getId(), "ACCEPTED", "Securing local encrypted storage and sync authentication.", "AppSec & key management", "Security review & threat model", "15 hrs/wk", null);

        Team team1 = new Team(UUID.randomUUID(), ch1.getId(), "ResilientLedger Collective",
            "Designing conflict-free offline shelter intake with audited municipal sync.", b1.getId(), 5, "SYN-CIVIC01");
        teamRepository.save(team1);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b1.getId(), "TEAM_LEAD", "Sync API & Team Coordination"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b2.getId(), "CONTRIBUTOR", "Accessible Offline Intake UI"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b6.getId(), "CONTRIBUTOR", "Threat Modeling & Encryption"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), orgLead3.getId(), "MENTOR", "Field Usability Advisor"));

        Workspace ws1 = new Workspace(UUID.randomUUID(), ch1.getId(), team1.getId(), "ResilientLedger Collective Workspace");
        workspaceRepository.save(ws1);

        // Assign orgLead1 as evaluator for ch1
        assignmentRepository.save(new EvaluatorAssignment(UUID.randomUUID(), ch1.getId(), ws1.getId(), orgLead1.getId(), orgLead1.getId()));

        Milestone m1 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 1: Sync Protocol & Threat Model",
            "Finalize offline mutation log format and threat model before UI buildout.", now.plus(Duration.ofDays(7)), 0, b1.getId());
        m1.setStatus("COMPLETED");
        Milestone m2 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 2: Offline Intake UI & Sync Engine",
            "Deliver WCAG-verified shelter intake form and conflict-safe merge endpoint.", now.plus(Duration.ofDays(21)), 1, b1.getId());
        m2.setStatus("IN_PROGRESS");
        Milestone m3 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 3: Pilot Load Test & Submission",
            "Simulate 500 concurrent shelter check-ins across intermittent links.", now.plus(Duration.ofDays(38)), 2, b1.getId());
        milestoneRepository.saveAll(List.of(m1, m2, m3));

        Task t1 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Document idempotent check-in event schema",
            "Define deterministic UUID event envelopes with Lamport clocks.", "HIGH", b1.getId(), now.minus(Duration.ofDays(2)), List.of("backend", "sync"), b1.getId());
        t1.setStatus("DONE");
        Task t2 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Complete PII threat model & zero-cache review",
            "Verify no personal data leaks into shared browser cache headers.", "URGENT", b6.getId(), now.minus(Duration.ofDays(1)), List.of("security"), b6.getId());
        t2.setStatus("DONE");
        Task t3 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Build keyboard-first intake form with offline queue indicator",
            "Ensure volunteer operators see explicit pending-sync counts.", "HIGH", b2.getId(), now.plus(Duration.ofDays(6)), List.of("frontend", "a11y"), b2.getId());
        t3.setStatus("IN_PROGRESS");
        Task t4 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Implement server-side conflict resolution endpoint",
            "Handle duplicate check-ins without overwriting intake notes.", "HIGH", b1.getId(), now.plus(Duration.ofDays(9)), List.of("backend"), b1.getId());
        t4.setStatus("IN_REVIEW");
        Task t5 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Draft volunteer quick-reference card",
            "One-page printable guide for shelter check-in desks.", "MEDIUM", b2.getId(), now.plus(Duration.ofDays(12)), List.of("docs"), b1.getId());
        t5.setStatus("TODO");
        Task t6 = new Task(UUID.randomUUID(), ws1.getId(), m3.getId(), "Verify municipal CSV export encoding across Excel/LibreOffice",
            "Guard against CSV formula injection on exported shelter logs.", "MEDIUM", b6.getId(), now.plus(Duration.ofDays(20)), List.of("security", "export"), b6.getId());
        t6.setStatus("BLOCKED");
        taskRepository.saveAll(List.of(t1, t2, t3, t4, t5, t6));

        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b1.getId(), null,
            "Milestone 1 architecture review is wrapped up. @arjun-mehta let's align on the pending-sync badge copy tomorrow morning."));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b2.getId(), null,
            "Sounds good @maya-lin — I've added keyboard shortcut hints and verified contrast at 4.5:1+ for low-light shelter tablets."));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), t3.getId(), b6.getId(), null,
            "Make sure IndexedDB stores only anonymized check-in tokens until an operator authenticates."));

        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "NIST Guide to Offline-Capable Public Safety Web Apps", "https://csrc.nist.gov", null,
            "Reference baseline for session lifetimes and offline queue sanitization.", "STANDARD",
            List.of("offline", "security"), "Applicable to shelter intake client threat boundaries.", b6.getId()));
        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "Municipal Emergency Shelter Intake Field Notes (2025)", "https://civicgrid.example.org/field-notes", null,
            "Observations from 3 regional shelter drills showing average check-in bottleneck causes.", "INTERVIEW",
            List.of("field-research", "intake"), "Volunteers need sub-45-second intake flow.", b2.getId()));

        UUID dec1Id = UUID.randomUUID();
        UUID dec2Id = UUID.randomUUID();
        DecisionRecord dec2 = new DecisionRecord(dec2Id, ws1.getId(),
            "ADR-002: Move Offline Queue to WebCrypto-Wrapped IndexedDB",
            "Supersedes ADR-001 after security review of shared shelter tablets.",
            "Use IndexedDB keyed by active operator shift with WebCrypto AES-GCM envelope cleared on sign-out.",
            "Plain IndexedDB vs WebCrypto-wrapped IndexedDB.",
            "Adds 18 lines of key-derivation code while preventing cross-shift data exposure.",
            "ACCEPTED", b6.getId());
        decisionRepository.saveAndFlush(dec2);

        DecisionRecord dec1 = new DecisionRecord(dec1Id, ws1.getId(),
            "ADR-001: Client Queue Storage Mechanism",
            "Browser must queue check-in records during 6+ hour blackouts.",
            "Initial prototype considered localStorage JSON arrays.",
            "IndexedDB with encrypted payload wrapper vs localStorage.",
            "localStorage 5 MB quota and synchronous I/O block main thread on large rosters.",
            "ACCEPTED", b1.getId());
        dec1.markSupersededBy(dec2Id);
        decisionRepository.saveAndFlush(dec1);

        // 6. Completed Workspaces + Evaluated Submissions + Sample Solutions (ch8 & ch9)
        seedCompletedSolution(
            ch8, "Civic Curb-Audit Squad", b2, b5, orgLead1,
            "Open Curb-Ramp Slope & Tactile Inspection Platform (Sample Demo)",
            "Delivered an accessible mobile-first field audit tool used across 14 neighborhood blocks during a municipal pilot, cutting manual spreadsheet transcription time.",
            "Tested with 6 city accessibility inspectors across 112 intersections; 100% WCAG 2.2 AA automated compliance.",
            "Offline photo compression before upload saved ~70% cellular bandwidth during field walks.",
            "Add municipal work-order webhook export in Phase 2.",
            "https://civicgrid.example.org/demos/curb-audit",
            "PUBLISHER_CONFIRMED",
            List.of(
                new MetricSeed("Intersections Audited in Pilot", "112", "intersections", "18/week baseline", "Field audit submission timestamps", "https://civicgrid.example.org/evidence/curb-pilot", "PUBLISHER_CONFIRMED"),
                new MetricSeed("Average Inspection Entry Time", "42", "seconds", "135 seconds (clipboard)", "Timed field walkthrough across 30 entries", "https://civicgrid.example.org/evidence/curb-timing", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(12))
        );

        seedCompletedSolution(
            ch9, "ColdChain Watchdog Team", b4, b3, orgLead2,
            "ESP32 Cold-Chain Vaccine Excursion Watchdog (Sample Demo)",
            "Built an ultra-low-power dual-probe vaccine refrigerator monitor with calibrated audible alerts and a 16-day LiFePO4 backup battery.",
            "Bench-tested across 14 simulated grid blackouts in environmental chamber.",
            "Replacing OLED display with bi-color e-ink + piezo buzzer cut standby draw by 62%.",
            "Publish open 3D-printable clip mount for older clinic units.",
            "https://verdantlabs.example.com/demos/cold-chain",
            "PLATFORM_VERIFIED",
            List.of(
                new MetricSeed("Outage Battery Autonomy", "16.4", "days", "14 day minimum target", "Continuous chamber draw test @ 25C", "https://verdantlabs.example.com/evidence/battery-log", "PLATFORM_VERIFIED"),
                new MetricSeed("Unit Bill of Materials (BOM)", "41.80", "USD", "65.00 USD ceiling", "Supplier quote rollup at 50-unit lot", "https://verdantlabs.example.com/evidence/bom-v2", "PUBLISHER_CONFIRMED")
            ),
            now.minus(Duration.ofDays(20))
        );

        // 3rd sample completed solution on ch4 or ch8? Let's attach one more on ch4 (already has teams? Let's make ch5 or a dedicated completed challenge? Actually let's keep ch1-ch7 open and add a 3rd completed challenge ch12 so there are 3 completed sample solutions!)
        Challenge ch12 = saveChallenge(
            eduOrg.getId(), orgLead3.getId(), cats.get("education"),
            "rural-radio-math-quiz-companion",
            "SMS-Free Community Radio Math Workbook Generator",
            "Generate printable, adaptive math problem booklets synchronized with regional community radio broadcasts.",
            "Rural students listening to educational radio lacked matching low-ink printable problem sets.",
            "Offline PDF booklet generator producing 2-page low-ink worksheets.",
            "Under 150 KB PDF output per week.",
            "Generator CLI + teacher web UI.",
            "Completed cohort.",
            "BEGINNER", "TEAM", "CLOSED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(100)), now.minus(Duration.ofDays(75)), now.minus(Duration.ofDays(30)),
            List.of("open-education", "print-ready"),
            List.of(skills.get("python"), skills.get("technical-writing"), skills.get("react")),
            48
        );
        seedCompletedSolution(
            ch12, "OpenInk Educators", b7, b2, orgLead3,
            "Low-Ink Radio Workbook Generator (Sample Demo)",
            "Created an open-source printable worksheet composer aligned to 12 weekly community radio math episodes.",
            "Reviewed by 4 rural middle-school teachers for readability and ink consumption.",
            "High-contrast monochrome SVG diagrams print cleanly on worn school duplicators.",
            "Add audio transcript QR option for areas with library internet.",
            "https://northbridge.example.edu/demos/openink",
            "EVIDENCE_ATTACHED",
            List.of(
                new MetricSeed("Toner Coverage per Worksheet", "6.2", "% page ink", "19% standard PDF", "Raster grayscale pixel density check", "https://northbridge.example.edu/evidence/ink-audit", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(28))
        );

        // 7. Sample moderation report & notifications so queues are populated cleanly
        reportRepository.save(new Report(
            UUID.randomUUID(), b3.getId(), "CHALLENGE", ch7.getId(),
            "Clarification needed on volunteer privacy terms",
            "Sample moderation item: please confirm whether interpreter language logs are purged after 30 days."
        ));

        notificationRepository.save(new Notification(
            UUID.randomUUID(), b1.getId(), "WORKSPACE_ACTIVITY",
            "Task ready for review",
            "Milestone 1 tasks completed in ResilientLedger Collective Workspace.",
            "/workspaces/" + ws1.getId(),
            Map.of("workspaceId", ws1.getId().toString())
        ));
        notificationRepository.save(new Notification(
            UUID.randomUUID(), b2.getId(), "WORKSPACE_ACTIVITY",
            "Maya Lin mentioned you",
            "Let's align on the pending-sync badge copy tomorrow morning.",
            "/workspaces/" + ws1.getId() + "?tab=discussion",
            Map.of("workspaceId", ws1.getId().toString())
        ));

        auditService.recordWithActor(admin.getId(), admin.getNormalizedEmail(), "DEV_SEED_INITIALIZED", "SYSTEM", null,
            Map.of("profile", "dev", "challenges", 12, "solutions", 3));
        log.info("SYNERGIA dev dataset initialized successfully.");
    }

    private User saveUser(
        String email, String role, String username, String displayName, String headline,
        String availability, int weeklyHours, String experienceLevel, String passwordHash,
        List<String> preferredRoles, List<String> interests, List<Skill> userSkills
    ) {
        UUID id = UUID.randomUUID();
        User u = new User(id, email, email.toLowerCase(), passwordHash, role);
        u.setEmailVerified(true);
        u = userRepository.save(u);

        UserProfile p = new UserProfile(u, username, displayName);
        p.setHeadline(headline);
        p.setBiography("SYNERGIA local development profile for " + displayName + " (" + experienceLevel.toLowerCase() + " contributor).");
        p.setAvailability(availability);
        p.setWeeklyHours(weeklyHours);
        p.setExperienceLevel(experienceLevel);
        p.setPreferredRoles(preferredRoles);
        p.setPortfolioLinks(List.of(new PortfolioLink("Portfolio", "https://example.org/" + username)));
        p.setVisibility("PUBLIC");
        profileRepository.save(p);

        for (String interest : interests) {
            userInterestRepository.save(new UserInterest(id, interest));
        }
        for (Skill s : userSkills) {
            if (s != null) {
                userSkillRepository.save(new UserSkill(UUID.randomUUID(), u, s, "ADVANCED", 4, "Verified in local dev seed"));
            }
        }
        return u;
    }

    private Organization saveOrg(String name, String slug, String desc, String orgType, String website, String verStatus, User owner) {
        UUID id = UUID.randomUUID();
        Organization org = new Organization(id, name, slug, desc, orgType, website, null, "PUBLIC", owner.getId());
        org.setVerificationStatus(verStatus);
        organizationRepository.save(org);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), id, owner.getId(), "OWNER"));
        return org;
    }

    private Challenge saveChallenge(
        UUID orgId, UUID creatorId, ChallengeCategory category, String slug, String title, String summary,
        String problemStatement, String desiredOutcome, String constraints, String deliverables, String eligibility,
        String difficulty, String participationMode, String status, boolean blindEval, int maxTeamSize,
        String rewardDesc, String rewardCurrency, Long rewardMinor,
        Instant opens, Instant closes, Instant due,
        List<String> tags, List<Skill> reqSkills, int popularity
    ) {
        UUID id = UUID.randomUUID();
        Challenge ch = new Challenge(id, slug, orgId, creatorId, category, title, summary, problemStatement, desiredOutcome, deliverables);
        ch.setBackgroundContext("Published by an organization seeking verifiable, real-world prototypes rather than theoretical slide decks.");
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
            ch.setRewardTerms("Rewards/grants are arranged directly off-platform by the sponsoring organization after final verification. SYNERGIA does not process payments.");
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
        reqSkills.stream().filter(java.util.Objects::nonNull).forEach(s ->
            reqSkillRepository.save(new ChallengeRequiredSkill(UUID.randomUUID(), id, s, "REQUIRED")));

        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Problem Fit & Field Validity",
            "Addresses core constraints with real-world usability.", 10, 40, 0));
        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Technical Reliability & Security",
            "Clean engineering, tests, and safe data boundaries.", 10, 35, 1));
        criterionRepository.save(new EvaluationCriterion(UUID.randomUUID(), id, "Documentation & Reproducibility",
            "Clear deployment steps, evidence, and handoff quality.", 10, 25, 2));
        return ch;
    }

    private void saveApplication(UUID challengeId, UUID applicantId, String status, String motivation,
                                 String exp, String contrib, String avail, String clarPrompt) {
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

    private record MetricSeed(String name, String value, String unit, String baseline, String method, String evidenceUrl, String status) {}

    private void seedCompletedSolution(
        Challenge ch, String teamName, User lead, User contributor, User publisher,
        String solTitle, String outcomeSummary, String validationNotes, String lessonsLearned, String futureWork,
        String demoUrl, String verStatus, List<MetricSeed> metrics, Instant publishedAt
    ) {
        Team team = new Team(UUID.randomUUID(), ch.getId(), teamName, "Delivered verified solution for " + ch.getTitle(), lead.getId(), ch.getMaxTeamSize(), "SYN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        teamRepository.save(team);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), lead.getId(), "TEAM_LEAD", "Architecture & Delivery Lead"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), contributor.getId(), "CONTRIBUTOR", "Validation & Field Testing"));

        Workspace ws = new Workspace(UUID.randomUUID(), ch.getId(), team.getId(), teamName + " Workspace");
        ws.setStatus("COMPLETED");
        workspaceRepository.save(ws);

        Milestone ms1 = new Milestone(UUID.randomUUID(), ws.getId(), "Prototype & Pilot Validation", "Field validation completed.", publishedAt.minus(Duration.ofDays(5)), 0, lead.getId());
        ms1.setStatus("COMPLETED");
        milestoneRepository.save(ms1);

        Task tDone = new Task(UUID.randomUUID(), ws.getId(), ms1.getId(), "Complete field pilot verification", "Pilot report approved by publisher.", "HIGH", lead.getId(), publishedAt.minus(Duration.ofDays(6)), List.of("pilot"), lead.getId());
        tDone.setStatus("DONE");
        taskRepository.save(tDone);

        Submission sub = new Submission(UUID.randomUUID(), ws.getId(), ch.getId(), 1, lead.getId(),
            solTitle + " — Final Package", outcomeSummary, demoUrl, demoUrl + "/repo", "FINALIZED", false, null);
        sub.setFinalOutcome("ACCEPTED");
        sub.setFinalDecisionNote("Meets all rubric criteria with verified field pilot evidence.");
        sub.setFinalizedBy(publisher.getId());
        sub.setFinalizedAt(publishedAt);
        submissionRepository.save(sub);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), sub.getId(), "PROTOTYPE", "Interactive Demo & Source", "Complete deliverable package", demoUrl, null));

        List<EvaluationCriterion> criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch.getId());
        Evaluation eval = new Evaluation(UUID.randomUUID(), sub.getId(), publisher.getId(), new BigDecimal("92.50"),
            "Strong engineering discipline and realistic field constraints handling.", true, "ACCEPT");
        evaluationRepository.save(eval);
        for (EvaluationCriterion c : criteria) {
            scoreRepository.save(new EvaluationScore(UUID.randomUUID(), eval.getId(), c.getId(), 9, "Verified against rubric."));
        }

        String solSlug = ch.getSlug() + "-solution";
        Solution sol = new Solution(UUID.randomUUID(), solSlug, ch.getId(), team.getId(), ws.getId(), sub.getId(),
            solTitle, outcomeSummary, validationNotes, lessonsLearned, futureWork, demoUrl, "PUBLIC", verStatus, true, lead.getId());
        sol.confirmByPublisher(publisher.getId(), verStatus);
        solutionRepository.save(sol);

        for (MetricSeed ms : metrics) {
            ImpactMetric im = new ImpactMetric(UUID.randomUUID(), sol.getId(), ms.name(), ms.value(), ms.unit(), ms.baseline(), ms.method(), ms.evidenceUrl(), ms.status());
            if ("PUBLISHER_CONFIRMED".equals(ms.status()) || "PLATFORM_VERIFIED".equals(ms.status())) {
                im.updateVerification(ms.status(), publisher.getId());
            }
            impactMetricRepository.save(im);
        }

        ContributionRecord cr1 = new ContributionRecord(UUID.randomUUID(), lead.getId(), ws.getId(), ch.getId(),
            "ACCEPTED_DELIVERABLE", solTitle, "Led implementation and delivery", demoUrl, "PUBLISHER_CONFIRMED");
        cr1.verify("PUBLISHER_CONFIRMED", publisher.getId());
        ContributionRecord cr2 = new ContributionRecord(UUID.randomUUID(), contributor.getId(), ws.getId(), ch.getId(),
            "ACCEPTED_DELIVERABLE", solTitle, "Field testing and validation analysis", demoUrl, "PUBLISHER_CONFIRMED");
        cr2.verify("PUBLISHER_CONFIRMED", publisher.getId());
        contributionRepository.saveAll(List.of(cr1, cr2));
    }
}
