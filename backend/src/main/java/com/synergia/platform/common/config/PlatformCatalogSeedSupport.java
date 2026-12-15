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
                "admin@synergia.local", "PLATFORM_ADMIN", "platform-admin", "Claire Pritchard",
                "Platform operations and security oversight lead",
                "Managed county transit IT migrations before stepping into governance review.",
                "Portland, OR", "America/Los_Angeles", "GitHub Notes", "https://github.com/synergia-demo/ops",
                "AVAILABLE", 20, "PRINCIPAL", hash,
                List.of("Architecture", "Security"), List.of("software-systems", "public-services"),
                List.of(
                    new SkillSeed(skills.get("java"), "EXPERT", 9, "Maintained municipal service backends"),
                    new SkillSeed(skills.get("postgresql"), "EXPERT", 8, "PostgreSQL HA & index tuning"),
                    new SkillSeed(skills.get("security-appsec"), "ADVANCED", 6, "OWASP audit lead")
                )
            );
            saveUser(
                "mod@synergia.local", "MODERATOR", "trust-reviewer", "Daniel Park",
                "Community standards and brief clarity reviewer",
                "Former municipal procurement officer checking challenge rubrics, data privacy clauses, and safety reports.",
                "Tacoma, WA", "America/Los_Angeles", "Review Notes", "https://danielpark.notes.invalid",
                "AVAILABLE", 25, "SENIOR", hash,
                List.of("Review", "Research"), List.of("accessibility", "public-services"),
                List.of(
                    new SkillSeed(skills.get("accessibility-wcag"), "ADVANCED", 5, "City portal WCAG audits"),
                    new SkillSeed(skills.get("ux-research"), "ADVANCED", 6, "Shelter desk field studies"),
                    new SkillSeed(skills.get("technical-writing"), "EXPERT", 7, "Plain-language RFPs")
                )
            );
        }

        User orgLeadHousing = saveUser(
            emailFor(interactiveDevMode, "civic@synergia.local", "housing-ops"), "USER",
            "rachel-morales", "Rachel Morales",
            "Operations coordinator for regional cold-weather emergency shelters",
            "Twelve years coordinating overnight gymnasium shelters, blanket inventories, and family intake volunteers.",
            "Portland, OR", "America/Los_Angeles", "Unit Page", "https://multnomah-housing.example.gov",
            "AVAILABLE", 15, "SENIOR", hash,
            List.of("Product Lead", "Evaluator"), List.of("software-systems", "public-services"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 6, "Designed shelter shift intake SOPs"),
                new SkillSeed(skills.get("postgresql"), "INTERMEDIATE", 4, "Shelter capacity exports"),
                new SkillSeed(skills.get("accessibility-wcag"), "ADVANCED", 5, "Tablet operator contrast rules")
            )
        );

        User orgLeadWater = saveUser(
            emailFor(interactiveDevMode, "verdant@synergia.local", "water-ops"), "USER",
            "kenji-takahashi", "Kenji Takahashi",
            "Field hydrology technician for agricultural tributary gauging stations",
            "Maintains 28 culvert level gauges along the Willamette basin and trains volunteer creek monitors.",
            "Salem, OR", "America/Los_Angeles", "Station Logs", "https://willamette-gauges.example.org",
            "AVAILABLE", 20, "PRINCIPAL", hash,
            List.of("Hardware Lead", "Evaluator"), List.of("sustainability", "hardware-iot"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "EXPERT", 10, "SDI-12 & LoRaWAN culvert nodes"),
                new SkillSeed(skills.get("pcb-hardware"), "ADVANCED", 7, "KiCad sensor carriers"),
                new SkillSeed(skills.get("python"), "ADVANCED", 6, "Calibration drift scripts")
            )
        );

        User orgLeadEdu = saveUser(
            emailFor(interactiveDevMode, "edu@synergia.local", "school-coop"), "USER",
            "deepa-subramanian", "Dr. Deepa Subramanian",
            "Assistive technology director for Cedar Valley public schools",
            "Helps AP science teachers convert locked PDF lab diagrams into tactile and keyboard-navigable study aids.",
            "Madison, WI", "America/Chicago", "District Lab", "https://cedarvalley.example.edu",
            "LIMITED", 10, "PRINCIPAL", hash,
            List.of("Curriculum Lead", "Mentor"), List.of("education", "accessibility"),
            List.of(
                new SkillSeed(skills.get("ux-research"), "EXPERT", 8, "Student screen-reader usability sessions"),
                new SkillSeed(skills.get("accessibility-wcag"), "EXPERT", 9, "District section-508 compliance"),
                new SkillSeed(skills.get("technical-writing"), "ADVANCED", 8, "Bilingual shop lab rubrics")
            )
        );

        User orgLeadTransit = saveUser(
            emailFor(interactiveDevMode, "transit@synergia.local", "transit-ops"), "USER",
            "owen-gallagher", "Owen Gallagher",
            "Bus stop infrastructure & paratransit route planner",
            "Works on bus shelter bench placements, curb-cut repair coordination, and depot charger scheduling.",
            "Minneapolis, MN", "America/Chicago", "Transit Data", "https://eastport-transit.example.org",
            "AVAILABLE", 16, "SENIOR", hash,
            List.of("Planner", "Evaluator"), List.of("sustainability", "accessibility"),
            List.of(
                new SkillSeed(skills.get("data-analysis"), "ADVANCED", 6, "GTFS detour analysis"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 5, "PostGIS transit joins"),
                new SkillSeed(skills.get("python"), "INTERMEDIATE", 4, "Route headways ETL")
            )
        );

        User orgLeadClinic = saveUser(
            emailFor(interactiveDevMode, "clinic@synergia.local", "clinic-ops"), "USER",
            "hannah-almansoor", "Hannah Al-Mansoor",
            "Clinic scheduler coordinating medical interpreter shifts across five neighborhood sites",
            "Runs volunteer shift rosters and paperless intake triage improvements without touching patient chart systems.",
            "Oakland, CA", "America/Los_Angeles", "Clinic Notes", "https://southside-clinics.example.org",
            "LIMITED", 12, "INTERMEDIATE", hash,
            List.of("Operations", "UX Research"), List.of("accessibility", "public-services", "education"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 5, "Clinic intake signage"),
                new SkillSeed(skills.get("ux-research"), "ADVANCED", 5, "Patient waiting-room studies"),
                new SkillSeed(skills.get("technical-writing"), "INTERMEDIATE", 4, "Volunteer handbooks")
            )
        );

        User orgLeadCold = saveUser(
            emailFor(interactiveDevMode, "cold@synergia.local", "cold-ops"), "USER",
            "benny-kowalski", "Benny Kowalski",
            "Regional food pantry & cooperative cold-room maintenance lead",
            "Keeps three donated walk-in coolers and two grain-moisture monitors running cleanly on a shoestring budget.",
            "Des Moines, IA", "America/Chicago", "Shop Bench", "https://prairie-coop.example.org",
            "AVAILABLE", 14, "SENIOR", hash,
            List.of("Hardware", "Maintainer"), List.of("hardware-iot", "sustainability"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "ADVANCED", 6, "ESP32 & DS18B20 thermistor rigs"),
                new SkillSeed(skills.get("pcb-hardware"), "INTERMEDIATE", 4, "DIN-rail relay boards"),
                new SkillSeed(skills.get("docker-devops"), "INTERMEDIATE", 3, "Local Grafana log collectors")
            )
        );

        // 8 Builders (including primary interactive demo leads Maya & Arjun)
        User b1 = saveUser(
            emailFor(interactiveDevMode, "maya@synergia.local", "builder-maya"), "USER",
            "maya-krishnan", "Maya Krishnan",
            "Backend & offline-sync developer working with civic nonprofits",
            "Eight years building Java/Spring APIs and PostgreSQL tools for county intake desks that cannot rely on stable LTE.",
            "Portland, OR", "America/Los_Angeles", "GitHub", "https://github.com/maya-k-demo",
            "AVAILABLE", 24, "SENIOR", hash,
            List.of("Team Lead", "Backend Engineer"), List.of("software-systems", "public-services", "sustainability"),
            List.of(
                new SkillSeed(skills.get("java"), "EXPERT", 8, "Spring Boot APIs for 3 county agencies"),
                new SkillSeed(skills.get("spring-boot"), "EXPERT", 7, "Transaction & outbox reliability"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 7, "Indexing & query tuning"),
                new SkillSeed(skills.get("react"), "ADVANCED", 4, "Internal admin dashboards")
            )
        );

        User b2 = saveUser(
            emailFor(interactiveDevMode, "arjun@synergia.local", "builder-arjun"), "USER",
            "arjun-deshmukh", "Arjun Deshmukh",
            "UI engineer focused on WCAG 2.2 keyboard navigation & low-bandwidth React",
            "Rebuilds government forms for screen-reader users and old library Chromebooks; regularly tests with NVDA.",
            "Seattle, WA", "America/Los_Angeles", "A11y Log", "https://arjun-a11y.example.org",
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
            emailFor(interactiveDevMode, "sofia@synergia.local", "builder-sofia"), "USER",
            "sofia-alvarez", "Sofia Alvarez",
            "Hydrology data analyst & municipal GIS script author",
            "Turns messy city spreadsheets, GTFS timetables, and creek logger CSVs into plain-spoken maps.",
            "Eugene, OR", "America/Los_Angeles", "Notebooks", "https://github.com/sofia-alvarez-demo",
            "AVAILABLE", 18, "INTERMEDIATE", hash,
            List.of("Data Analyst", "Domain Researcher"), List.of("sustainability", "public-services"),
            List.of(
                new SkillSeed(skills.get("python"), "ADVANCED", 5, "Pandas & shapely geospatial scripts"),
                new SkillSeed(skills.get("data-analysis"), "ADVANCED", 5, "Storm-runoff & transit equity"),
                new SkillSeed(skills.get("postgresql"), "INTERMEDIATE", 3, "Spatial aggregate queries"),
                new SkillSeed(skills.get("domain-research"), "ADVANCED", 4, "Field utility interviews")
            )
        );

        User b4 = saveUser(
            emailFor(interactiveDevMode, "liam@synergia.local", "builder-liam"), "USER",
            "liam-gallagher", "Liam Gallagher",
            "Low-power sensor firmware developer & KiCad board layout hobbyist",
            "Builds coin-cell and solar telemetry loggers that survive wet basements and Midwestern winters.",
            "Madison, WI", "America/Chicago", "Hardware Repo", "https://github.com/liam-hw-demo",
            "AVAILABLE", 22, "SENIOR", hash,
            List.of("Hardware Engineer", "Firmware"), List.of("hardware-iot", "sustainability"),
            List.of(
                new SkillSeed(skills.get("embedded-iot"), "EXPERT", 8, "ESP32 & STM32 sleep optimization"),
                new SkillSeed(skills.get("pcb-hardware"), "ADVANCED", 6, "4-layer weatherproof sensor boards"),
                new SkillSeed(skills.get("python"), "INTERMEDIATE", 4, "Bench fixture serial loggers")
            )
        );

        User b5 = saveUser(
            emailFor(interactiveDevMode, "hana@synergia.local", "builder-hana"), "USER",
            "hana-sato", "Hana Sato",
            "Service designer simplifying volunteer & trade-school paper checklists",
            "Shadows shelter coordinators and pantry teams before sketching a single screen.",
            "Chicago, IL", "America/Chicago", "Field Notes", "https://hanasato.example.org",
            "LIMITED", 12, "INTERMEDIATE", hash,
            List.of("Product Designer", "UX Researcher"), List.of("accessibility", "public-services", "education"),
            List.of(
                new SkillSeed(skills.get("product-design"), "ADVANCED", 5, "Compact 360px phone forms"),
                new SkillSeed(skills.get("ux-research"), "ADVANCED", 6, "Bilingual shelter usability walks"),
                new SkillSeed(skills.get("technical-writing"), "INTERMEDIATE", 4, "Printable laminated desk cards")
            )
        );

        User b6 = saveUser(
            emailFor(interactiveDevMode, "noah@synergia.local", "builder-noah"), "USER",
            "noah-boateng", "Noah Boateng",
            "Application security tester specializing in offline browser storage & EXIF safety",
            "Performs threat modeling for shared clinic laptops, volunteer CSV exports, and token-rotation APIs.",
            "Boston, MA", "America/New_York", "Security Notes", "https://noahsec.example.org",
            "AVAILABLE", 15, "SENIOR", hash,
            List.of("Security Reviewer", "DevOps"), List.of("software-systems", "public-services"),
            List.of(
                new SkillSeed(skills.get("security-appsec"), "EXPERT", 7, "Browser storage & OWASP ASVS checks"),
                new SkillSeed(skills.get("docker-devops"), "ADVANCED", 5, "Rootless container deployments"),
                new SkillSeed(skills.get("java"), "INTERMEDIATE", 4, "Spring Security filter hardening")
            )
        );

        User b7 = saveUser(
            emailFor(interactiveDevMode, "clara@synergia.local", "builder-clara"), "USER",
            "clara-beaumont", "Clara Beaumont",
            "Former trade-school lab coordinator & plain-language curriculum writer",
            "Converts dense regulatory checklists and math guides into low-ink PDFs and phone-friendly forms.",
            "Burlington, VT", "America/New_York", "Curriculum Pack", "https://clarab.example.org",
            "AVAILABLE", 16, "INTERMEDIATE", hash,
            List.of("Documentation", "Contributor"), List.of("education", "accessibility"),
            List.of(
                new SkillSeed(skills.get("technical-writing"), "EXPERT", 6, "Vocational instructor playbooks"),
                new SkillSeed(skills.get("react"), "INTERMEDIATE", 3, "Checklist preview apps"),
                new SkillSeed(skills.get("domain-research"), "ADVANCED", 5, "Rural school printer constraints")
            )
        );

        User b8 = saveUser(
            emailFor(interactiveDevMode, "tomas@synergia.local", "builder-tomas"), "USER",
            "tomasz-zielinski", "Tomasz Zielinski",
            "Python & SQL developer optimizing utility charging and queue diagnostics",
            "Writes clean deterministic scheduling jobs and municipal permit SLA reports.",
            "Minneapolis, MN", "America/Chicago", "Code & Data", "https://github.com/tzielinski-demo",
            "LIMITED", 10, "INTERMEDIATE", hash,
            List.of("Data Engineer", "Backend"), List.of("sustainability", "software-systems"),
            List.of(
                new SkillSeed(skills.get("python"), "ADVANCED", 5, "Deterministic MILP/tariff schedules"),
                new SkillSeed(skills.get("postgresql"), "ADVANCED", 5, "Window function bottleneck queries"),
                new SkillSeed(skills.get("data-analysis"), "INTERMEDIATE", 4, "Permit turnaround baselines")
            )
        );

        // 2. Organizations (6 distinct civic/water/school/transit/clinic/co-op entities)
        Organization shelterOrg = saveOrg(
            "Metro King Emergency Housing", "metro-king-housing",
            "Regional shelter coordination office operating winter warming centers, supply warehouses, and volunteer check-in desks.",
            "CIVIC", "https://metrokinghousing.example.gov", "VERIFIED", orgLeadHousing
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), shelterOrg.getId(), b6.getId(), "CHALLENGE_MANAGER"));
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), shelterOrg.getId(), b1.getId(), "MEMBER"));

        Organization waterOrg = saveOrg(
            "Willamette Basin Water District", "willamette-water",
            "Public watershed cooperative maintaining stream gauges, turbidity monitoring points, and small-farm irrigation intakes.",
            "NONPROFIT", "https://willamettewater.example.org", "VERIFIED", orgLeadWater
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), waterOrg.getId(), b4.getId(), "CHALLENGE_MANAGER"));

        Organization eduOrg = saveOrg(
            "Cedar Valley School Tech Co-op", "cedar-valley-coop",
            "Nineteen-school technology cooperative developing accessible STEM tools, braille proofing utilities, and shop checklists.",
            "UNIVERSITY", "https://cedarvalley.example.edu", "VERIFIED", orgLeadEdu
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), eduOrg.getId(), b2.getId(), "MEMBER"));

        Organization transitOrg = saveOrg(
            "Eastport Transit Collective", "eastport-transit",
            "Mid-size regional bus and paratransit operations group managing shelter benches, detour notices, and depot charging.",
            "CIVIC", "https://eastporttransit.example.org", "VERIFIED", orgLeadTransit
        );
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), transitOrg.getId(), b8.getId(), "CHALLENGE_MANAGER"));

        Organization clinicOrg = saveOrg(
            "Southside Community Clinic Network", "southside-clinics",
            "Neighborhood walk-in clinic group coordinating volunteer medical interpreters and summer heat relief check-ins.",
            "COMMUNITY", "https://southsideclinics.example.org", "UNVERIFIED", orgLeadClinic
        );

        Organization coldOrg = saveOrg(
            "Prairie Grain & Cold Co-op", "prairie-cold-coop",
            "Agricultural storage cooperative sharing refrigerated pantry rooms, frost sensors, and rural distribution logistics.",
            "STARTUP", "https://prairiecold.example.org", "VERIFIED", orgLeadCold
        );

        // 3. Challenges (14 PUBLISHED + 6 CLOSED + 2 PENDING_REVIEW + 2 DRAFT)
        Instant now = Instant.now();

        Challenge ch1 = saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("public-services"),
            "offline-first-shelter-intake-ledger",
            "Emergency Shelter Intake & Bed Count Roster (Offline Tablet Mode)",
            "Replace yellow paper clipboards at gymnasium storm shelters with an offline-ready browser intake tool that reconciles safely once Wi-Fi returns.",
            "During multi-day windstorms, municipal gymnasium shelters drop cellular backhaul and run on donated Android tablets. Volunteers currently write intake names on carbon-copy sheets and re-key them twice the next morning, causing double-counted cots and delayed blanket deliveries.",
            "A conflict-safe web intake desk keeping local shift logs encrypted per operator session, reconciling cot counts against municipal headquarters cleanly.",
            "Must operate without cell service for 12 hours, zero PII in browser localStorage/public caches, and clean CSV export immune to formula injection.",
            "Working React client, Spring/PostgreSQL sync spec, offline conflict unit tests, and 1-page volunteer desk card.",
            "Teams of 2-5 covering React accessibility, backend sync, and storage threat review.",
            "ADVANCED", "TEAM", "PUBLISHED", true, 5,
            "Municipal emergency operations mini-grant arranged directly by Metro King Housing", "USD", 350000L,
            now.minus(Duration.ofDays(20)), now.plus(Duration.ofDays(18)), now.plus(Duration.ofDays(45)),
            List.of("offline-sync", "emergency-response", "privacy"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("security-appsec")),
            48
        );

        Challenge ch2 = saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("hardware-iot"),
            "lorawan-storm-drain-silt-probe",
            "LoRaWAN Storm-Drain Silt & Turbidity Probe Under $60/Node",
            "Build an open-hardware optical backscatter node that warns small irrigation districts when creek sediment spikes overnight.",
            "Commercial continuous turbidity probes run $1,400 apiece and clog on leaf litter within a week. Rural water districts need a low-cost submerged optical pair wired cleanly into LoRaWAN with a shroud farmers can wipe off with a brush.",
            "KiCad PCB schematics, C/Python sleep firmware lasting 90 days on an 18650 solar trickle cell, and 72-hour mud-bucket calibration logs.",
            "BOM must stay under $60 at 50-unit batch quantities; deep sleep under 120 uA; IP65 potting-ready connector housing.",
            "KiCad Gerber zip, C/Python firmware repo, NTU calibration spreadsheet, and PVC housing cut list.",
            "Solo hardware builders or small firmware/PCB pairs.",
            "EXPERT", "EITHER", "PUBLISHED", false, 4,
            "Field pilot parts stipend from Willamette Basin Water District", "USD", 480000L,
            now.minus(Duration.ofDays(14)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(60)),
            List.of("lorawan", "watershed", "open-hardware"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")),
            41
        );

        Challenge ch3 = saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("accessibility"),
            "keyboard-chemistry-diagram-navigator",
            "Keyboard-Navigable Organic Chemistry Equation & Diagram Reader",
            "Give screen-reader AP Chemistry students semantic tree navigation over reaction diagrams currently trapped inside PNG worksheets.",
            "High school chemistry assessments regularly paste cropped reaction PNGs with two words of alt text, forcing blind students to wait for aides during timed lab quizzes.",
            "A WCAG 2.2 AA React component letting students arrow through reactants, catalysts, electron arrows, and balanced products in NVDA or VoiceOver.",
            "Runs 100% client-side with zero external speech API charges; full keyboard focus indicators and ARIA live announcements.",
            "Interactive component library, axe-core + manual NVDA verification notes, and 10 converted sample curriculum problems.",
            "Frontend accessibility engineers and STEM educators.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "District assistive curriculum fellowship", "USD", 180000L,
            now.minus(Duration.ofDays(11)), now.plus(Duration.ofDays(21)), now.plus(Duration.ofDays(49)),
            List.of("wcag", "chemistry", "screen-reader"),
            List.of(skills.get("react"), skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("ux-research")),
            36
        );

        Challenge ch4 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("sustainability"),
            "bus-stop-shade-heat-exposure-map",
            "Bus Stop Shade Deficit & Heat Exposure Priority Map",
            "Join municipal street-tree CSVs with bus boarding counts and surface heat bands to rank which concrete bus stops need shade shelters first.",
            "Public works teams plant street trees in evenly spaced blocks instead of targeting exposed concrete bus stops where riders wait 20 minutes on 98F summer afternoons.",
            "A transparent Python and PostgreSQL ranking notebook plus static GeoJSON export that neighborhood associations can inspect line by line.",
            "Must use open public GTFS and municipal tree tables only; every weight formula must be editable and non-opaque.",
            "Reproducible Python script, PostgreSQL aggregation view, methodology note, and neighborhood ranking export.",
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
            "adu-permit-bottleneck-diagnostics",
            "ADU Building Permit Revision & SLA Bottleneck Analyzer",
            "Pinpoint which setback and electrical plan-check checklists send backyard cottage permits into three-month resubmission loops.",
            "Small homeowners building backyard apartments get bounced between zoning, fire marshal, and drainage desks with conflicting correction memos, stretching simple permits past 75 days.",
            "An anonymized CSV ingest tool and stage-turnaround breakdown highlighting repeat correction codes without exposing homeowner identities.",
            "All homeowner names, phone numbers, and parcel street numbers must be stripped on import before persistence.",
            "CSV sanitizer, PostgreSQL bottleneck views, and reproducible benchmark fixture anonymized from 400 permits.",
            "Backend/SQL and data builders.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Civic reporting tooling stipend", "USD", 220000L,
            now.minus(Duration.ofDays(6)), now.plus(Duration.ofDays(27)), now.plus(Duration.ofDays(62)),
            List.of("permits", "housing", "analytics"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("react"), skills.get("data-analysis")),
            27
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("education"),
            "bilingual-trade-shop-signoff-sheets",
            "Bilingual Trade-School Shop Sign-Off & Tool Checklist",
            "Let evening carpentry and wiring instructors record safety pass-offs on phones in English and Spanish with zero shop-floor Wi-Fi.",
            "Vocational instructors check off lockout-tagout and saw safety competencies across bilingual cohorts on greasy clipboards, then lose two hours typing totals on Friday.",
            "A 360px phone checklist screen supporting offline queued check-offs and printable weekly cohort sign-off sheets.",
            "Zero external accounts for students; exports standard Excel/CSV attendance summary cleanly.",
            "Mobile web UI, bilingual term glossary JSON, and instructor walkthrough guide.",
            "Designers, technical writers, and React builders.",
            "BEGINNER", "EITHER", "PUBLISHED", false, 3,
            "Open curriculum micro-grant", "USD", 120000L,
            now.minus(Duration.ofDays(5)), now.plus(Duration.ofDays(33)), now.plus(Duration.ofDays(68)),
            List.of("vocational", "bilingual", "mobile"),
            List.of(skills.get("react"), skills.get("product-design"), skills.get("technical-writing")),
            22
        );

        Challenge ch7 = saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("public-services"),
            "clinic-interpreter-shift-matrix",
            "Walk-In Clinic Spanish & Tagalog Interpreter Shift Matrix",
            "Coordinate volunteer medical interpreter blocks across five neighborhood walk-in clinics without keeping any patient health details.",
            "Clinic coordinators pass a shared spreadsheet around via email every Wednesday, causing accidental double-shifts and exposing personal mobile numbers to every volunteer.",
            "Conflict-checked interpreter shift scheduling grid keyed purely by clinic block and language pair.",
            "Must store zero patient names, appointment reasons, or chart notes inside scheduling tables.",
            "Scheduling REST API, conflict test suite, and coordinator roster screen.",
            "Teams of 2-4.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            null, null, null,
            now.minus(Duration.ofDays(4)), now.plus(Duration.ofDays(22)), now.plus(Duration.ofDays(47)),
            List.of("clinics", "scheduling", "privacy"),
            List.of(skills.get("spring-boot"), skills.get("postgresql"), skills.get("ux-research")),
            25
        );

        saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("software-systems"),
            "library-daisy-audiobook-repair-tracker",
            "Library Spoken-Word MP3 & Daisy Player Repair Bench Tracker",
            "Help public library volunteers track jammed tactile buttons, battery swaps, and returned parts across senior-home audio players.",
            "Regional talking-book libraries repair 90 loaned players a month in a back room using index cards tucked inside battery doors.",
            "Clean workbench ticket tracker linking unit serial number, common spare part stock, and patron wait queue.",
            "Fast barcode-optional lookup and zero patron PII saved alongside bench repair tickets.",
            "Lightweight Spring/React ticket bench and CSV parts reorder sheet.",
            "Solo full-stack or frontend+docs duo.",
            "BEGINNER", "SOLO", "PUBLISHED", false, 1,
            "Library technology volunteer award", "USD", 90000L,
            now.minus(Duration.ofDays(4)), now.plus(Duration.ofDays(24)), now.plus(Duration.ofDays(52)),
            List.of("libraries", "repair", "inventory"),
            List.of(skills.get("react"), skills.get("postgresql"), skills.get("accessibility-wcag")),
            18
        );

        Challenge ch9 = saveChallenge(
            coldOrg.getId(), orgLeadCold.getId(), cats.get("hardware-iot"),
            "pantry-walkin-cooler-defrost-logger",
            "Community Pantry Walk-In Cooler Defrost & Buzzer Logger",
            "Catch Sunday-night evaporator freeze-ups early with a $25 dual-sensor thermistor box that logs local CSVs and sounds a hallway buzzer at 41F.",
            "Three neighborhood pantries lost thousands of pounds of milk and produce when aging walk-in defrost timers stuck on Friday nights unnoticed until Monday volunteer intake.",
            "Two-probe ESP32 logger writing hourly CSVs over local mDNS plus dry-contact buzzer alarm when above 41F for 30 minutes.",
            "Uses standard UL-listed low-voltage probes; never touches compressor mains wiring; runs locally without cloud fees.",
            "Wiring diagram, Arduino/ESP-IDF code, threshold hysteresis test logs, and printable pantry setup checklist.",
            "Hardware and embedded builders.",
            "INTERMEDIATE", "EITHER", "PUBLISHED", false, 3,
            "Co-op equipment bench grant", "USD", 160000L,
            now.minus(Duration.ofDays(3)), now.plus(Duration.ofDays(26)), now.plus(Duration.ofDays(58)),
            List.of("food-pantry", "cold-storage", "esp32"),
            List.of(skills.get("embedded-iot"), skills.get("pcb-hardware"), skills.get("python")),
            31
        );

        saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("public-services"),
            "detention-pond-exif-stripped-photo-reporter",
            "Municipal Detention Pond Maintenance Photo & EXIF Stripper",
            "Let park crews log clogged culvert grates with a browser upload tool that strips camera metadata while preserving pond ID and inspection pin.",
            "Watershed volunteers send compressed texting screenshots without pond numbers, or raw camera uploads containing home location headers.",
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
            "Freshman Physics USB Oscilloscope CSV Cleaner & Plotter",
            "Fix malformed UTF-8 headers and dropped sample lines from $35 pocket USB scopes so high-school lab periods aren't wasted debugging Excel imports.",
            "High-school physics classes spend 25 minutes of every 50-minute lab trying to clean BOM characters and inconsistent decimal commas exported by cheap pocket oscilloscopes.",
            "Drag-and-drop local browser sanitizer normalizing timestamps, detecting clipped channels, and exporting clean CSV/SVG step plots.",
            "100% browser execution; works offline on managed school Chromebooks.",
            "Static client-side utility + test corpus of sample scope CSV dumps.",
            "Solo developer or student engineer.",
            "BEGINNER", "SOLO", "PUBLISHED", false, 1,
            null, null, null,
            now.minus(Duration.ofDays(2)), now.plus(Duration.ofDays(34)), now.plus(Duration.ofDays(65)),
            List.of("stem-labs", "csv", "chromebooks"),
            List.of(skills.get("javascript"), skills.get("data-analysis"), skills.get("product-design")),
            14
        );

        saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("accessibility"),
            "storefront-ramp-door-clearance-registry",
            "Wheelchair Ramp Slope & Door Clearance Storefront Registry",
            "Publish concrete storefront entry facts—threshold height in inches, door pull force, and aisle turning radius—beyond vague consumer star ratings.",
            "Wheelchair users routinely read 'wheelchair friendly' reviews only to arrive at a 3-inch entry lip and narrow restroom corridor.",
            "Structured municipal review & volunteer field survey tool with verified photo evidence links and accessible public map filters.",
            "Strict WCAG AA keyboard form + moderated entry publication.",
            "Field survey form, PostgreSQL clearance schema, and exportable neighborhood GeoJSON.",
            "Teams of 2-4.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 4,
            "Neighborhood accessibility grant", "USD", 150000L,
            now.minus(Duration.ofDays(2)), now.plus(Duration.ofDays(28)), now.plus(Duration.ofDays(60)),
            List.of("wheelchair-access", "field-survey", "wcag"),
            List.of(skills.get("react"), skills.get("accessibility-wcag"), skills.get("ux-research")),
            20
        );

        saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("sustainability"),
            "depot-ev-van-charger-load-balancer",
            "Maintenance Fleet EV Van Depot Charger Load Balancer",
            "Schedule 14 municipal maintenance vans across six 11 kW chargers after 4:30 PM without tripping the depot panel or missing morning routes.",
            "Utility demand charges spike when every maintenance driver plugs in simultaneously at shift end, while half the vans only drove 22 miles that day.",
            "Deterministic charging schedule generator factoring route departure times, minimum SOC targets, and time-of-use utility windows.",
            "Explainable algorithmic rules with full conflict logs; zero black-box scheduling.",
            "Python/Java scheduler library, CSV tariff importer, and dispatch operator shift preview.",
            "Engineers interested in grid/depot scheduling.",
            "ADVANCED", "TEAM", "PUBLISHED", false, 4,
            "Clean fleet pilot prize", "USD", 300000L,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(32)), now.plus(Duration.ofDays(70)),
            List.of("ev-fleet", "load-balancing", "scheduling"),
            List.of(skills.get("java"), skills.get("python"), skills.get("data-analysis")),
            17
        );

        saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("software-systems"),
            "scanned-invoice-high-contrast-table-reader",
            "Local High-Contrast PDF Table Extractor for Clerk Treasurers",
            "Convert scanned multi-column contractor invoices into keyboard-navigable high-contrast HTML tables locally for visually impaired bookkeepers.",
            "Nonprofit treasurers with low vision receive vendor invoices as flat scanned PDFs with tiny 7pt gray line items that screen magnifiers turn blurry.",
            "Offline-only table extraction pipeline producing high-contrast navigable HTML/CSV outputs with explicit cell confidence highlights.",
            "Invoices contain banking/tax numbers and must never leave the local machine.",
            "Local parser, high-contrast keyboard viewer, and regression test invoices.",
            "Teams of 2-3.",
            "INTERMEDIATE", "TEAM", "PUBLISHED", false, 3,
            "Civic bookkeeping accessibility grant", "USD", 200000L,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(35)), now.plus(Duration.ofDays(72)),
            List.of("invoices", "low-vision", "local-first"),
            List.of(skills.get("python"), skills.get("accessibility-wcag"), skills.get("react")),
            16
        );

        // 4. Six Completed/Closed Challenges Powering the Public Impact Registry (6 authentic non-"Sample Demo" Solutions!)
        Challenge chClosed1 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("accessibility"),
            "curb-ramp-field-audit-companion",
            "Sidewalk Curb-Ramp Slope & Tactile Paving Field Audit Companion",
            "Structured municipal sidewalk slope & tactile-paving inspection workflow replacing inconsistent clipboard checklists.",
            "City accessibility teams needed standardized field measurements across residential intersections to prioritize concrete crew repairs.",
            "Accessible mobile field form producing reproducible GeoJSON curb repair queues.",
            "Offline capture + WCAG AA UI.",
            "Inspection web app, rubric criteria, and GIS export.",
            "Completed pilot cohort.",
            "INTERMEDIATE", "TEAM", "CLOSED", false, 4,
            "Civic Accessibility Award", "USD", 250000L,
            now.minus(Duration.ofDays(95)), now.minus(Duration.ofDays(62)), now.minus(Duration.ofDays(14)),
            List.of("ada", "curb-ramps", "field-audit"),
            List.of(skills.get("react"), skills.get("accessibility-wcag"), skills.get("postgresql")),
            64
        );
        seedCompletedSolution(
            chClosed1, "Beacon Street Field Crew", b2, b5, orgLeadTransit,
            "Municipal Curb-Ramp & Tactile Slope Inspection Tool",
            "Used by six city sidewalk inspectors across 112 neighborhood corners during a two-month concrete repair audit, replacing manual spreadsheet re-entry.",
            "Evaluated alongside county ADA coordinators across 112 intersections; passed automated axe-core and VoiceOver checks.",
            "Compressing inspection photos on-device before upload cut cellular data use roughly 70% along outer bus corridors.",
            "Add municipal 311 repair ticket webhook export next quarter.",
            "https://eastporttransit.example.org/solutions/curb-audit",
            "PUBLISHER_CONFIRMED",
            List.of(
                new MetricSeed("Intersections Audited", "112", "corners", "18/week baseline", "Timestamped inspector submissions across 8 zones", "https://eastporttransit.example.org/evidence/curb-pilot", "PUBLISHER_CONFIRMED"),
                new MetricSeed("Entry Time per Corner", "42", "seconds", "135 seconds (clipboard)", "Timed field comparison over 30 corners", "https://eastporttransit.example.org/evidence/curb-timing", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(12))
        );

        Challenge chClosed2 = saveChallenge(
            coldOrg.getId(), orgLeadCold.getId(), cats.get("hardware-iot"),
            "clinic-cold-chain-fridge-watchdog",
            "Rural Clinic Cold-Chain Excursion Logger & Lobby Buzzer",
            "Low-power dual-probe vaccine fridge monitor with audible nurse-station buzzer during off-hours power brownouts.",
            "Rural health posts lacked multi-day battery backup logging when overnight grid outages warmed vaccine doors past 8C.",
            "Calibrated open firmware and clinic log viewer running 14+ days on backup cell.",
            "Outage battery life >= 14 days; BOM under $50.",
            "Firmware source, chamber calibration table, and buzzer wiring.",
            "Completed hardware cohort.",
            "ADVANCED", "TEAM", "CLOSED", false, 4,
            "Rural Cold-Chain Grant", "USD", 400000L,
            now.minus(Duration.ofDays(112)), now.minus(Duration.ofDays(78)), now.minus(Duration.ofDays(22)),
            List.of("cold-chain", "iot", "rural-clinics"),
            List.of(skills.get("embedded-iot"), skills.get("python"), skills.get("docker-devops")),
            59
        );
        seedCompletedSolution(
            chClosed2, "Prairie Bench Builders", b4, b3, orgLeadCold,
            "Dual-Probe Vaccine Fridge Outage Monitor & Alarm",
            "Engineered a dual-thermistor logger with latching buzzer alert and 16.4-day LiFePO4 standby autonomy verified across 14 simulated power brownouts.",
            "Bench-tested inside an environmental chamber cycling 2C-28C across 14 simulated outages with NIST-traceable reference thermometer.",
            "Swapping OLED screens for a tiny bi-color status LED plus piezo chime lowered standby current draw by 62%.",
            "Publish printable snap-fit DIN mount for older clinic refrigerators.",
            "https://prairiecold.example.org/solutions/fridge-watchdog",
            "PLATFORM_VERIFIED",
            List.of(
                new MetricSeed("Blackout Battery Autonomy", "16.4", "days", "14 day minimum", "Continuous chamber draw log at 25C", "https://prairiecold.example.org/evidence/battery-log", "PLATFORM_VERIFIED"),
                new MetricSeed("Unit Parts Cost (50-lot)", "41.80", "USD", "50.00 USD ceiling", "Mouser/DigiKey quote sheet", "https://prairiecold.example.org/evidence/bom-v2", "PUBLISHER_CONFIRMED")
            ),
            now.minus(Duration.ofDays(20))
        );

        Challenge chClosed3 = saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("education"),
            "community-radio-math-workbook-composer",
            "Low-Ink Community Radio Math Worksheet Generator",
            "Produce compact, monochrome printable math packets matched to rural community radio lesson broadcasts.",
            "Students tuning into regional educational radio lessons lacked affordable matching printed problem sets on school duplicator paper.",
            "Deterministic PDF generator creating crisp 2-page packets under 150 KB.",
            "Maximum 150 KB per weekly booklet; high contrast monochrome output.",
            "Python CLI, teacher form preview, and sample grade 6-8 templates.",
            "Completed education cohort.",
            "BEGINNER", "TEAM", "CLOSED", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(102)), now.minus(Duration.ofDays(72)), now.minus(Duration.ofDays(29)),
            List.of("open-education", "print-ready"),
            List.of(skills.get("python"), skills.get("technical-writing"), skills.get("react")),
            49
        );
        seedCompletedSolution(
            chClosed3, "Cedar Ink Co-op", b7, b2, orgLeadEdu,
            "Monochrome Radio-Aligned Math Packet Composer",
            "Built a static worksheet builder generating 12 weeks of crisp high-contrast math packets that cut toner consumption roughly in thirds on school risographs.",
            "Reviewed by four middle-school teachers for readability and ink density on recycled paper.",
            "Replacing filled gray boxes with cross-hatched SVG grid strokes prevented ink smudging on older school duplicators.",
            "Add Spanish/Hmong teacher answer-key sidecars.",
            "https://cedarvalley.example.edu/solutions/radio-packets",
            "EVIDENCE_ATTACHED",
            List.of(
                new MetricSeed("Page Toner Ink Density", "6.2", "% page area", "19% standard workbook PDF", "Grayscale raster pixel coverage test", "https://cedarvalley.example.edu/evidence/ink-audit", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(28))
        );

        Challenge chClosed4 = saveChallenge(
            transitOrg.getId(), orgLeadTransit.getId(), cats.get("software-systems"),
            "gtfs-paratransit-detour-checker",
            "Paratransit Curb Detour & Elevator Outage Alert Diff",
            "Cross-check daily utility street-closure bulletins against GTFS accessibility stops so paratransit dispatchers flag blocked transfers before 6 AM.",
            "Temporary water-main closures frequently block wheelchair bus bays for days before dispatch bulletins catch the detour impact.",
            "Automated street-segment diff pipeline flagging affected accessible stops every morning.",
            "Runs locally on county schedules; exports plain-text dispatcher alerts.",
            "Java diff engine, PostGIS query suite, and dispatch alert digest.",
            "Completed cohort.",
            "INTERMEDIATE", "TEAM", "CLOSED", false, 4,
            "Transit Reliability Stipend", "USD", 200000L,
            now.minus(Duration.ofDays(88)), now.minus(Duration.ofDays(55)), now.minus(Duration.ofDays(18)),
            List.of("gtfs", "paratransit", "civic-ops"),
            List.of(skills.get("java"), skills.get("postgresql"), skills.get("data-analysis")),
            52
        );
        seedCompletedSolution(
            chClosed4, "North Pier Dispatch Group", b8, b1, orgLeadTransit,
            "Automated GTFS Wheelchair Stop Detour Checker",
            "Caught 98.4% of curb-bay construction conflicts across 42 municipal street closure notices before morning paratransit rollouts.",
            "Validated historically against six weeks of Spring utility repair notices and dispatch incident logs.",
            "Fuzzy street-suffix normalization ('Ave' vs 'Avenue' / directional prefixes) eliminated most missed matches.",
            "Publish RSS/webhook adapter for partner senior shuttles.",
            "https://eastporttransit.example.org/solutions/detour-diff",
            "PUBLISHER_CONFIRMED",
            List.of(
                new MetricSeed("Detour Conflict Detection Rate", "98.4", "% notices", "61% manual review", "6-week historical permit vs dispatch audit", "https://eastporttransit.example.org/evidence/detour-recall", "PUBLISHER_CONFIRMED"),
                new MetricSeed("Morning Triage Runtime", "3.4", "seconds", "35 minutes manual scan", "Full 1,400-stop GTFS pass", "https://eastporttransit.example.org/evidence/runtime-bench", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(16))
        );

        Challenge chClosed5 = saveChallenge(
            eduOrg.getId(), orgLeadEdu.getId(), cats.get("accessibility"),
            "braille-embosser-brf-linter",
            "Batch .brf Page-Break & Margin Linter for School Braille Embossers",
            "Detect orphaned chemical formulas and overflow line wraps inside `.brf` Nemeth braille files before wasting expensive heavy braille cardstock.",
            "Braille transcribers often discover formatting wrap glitches only after feeding 180 pages of thick tractor paper through a school embosser.",
            "Fast command-line and browser `.brf` file inspector catching width, page-number, and orphan heading errors in under a second.",
            "Must handle 40-cell and 32-cell carriage modes strictly offline.",
            "Browser/CLI linter, rule explanations, and test `.brf` corpus.",
            "Completed accessibility cohort.",
            "INTERMEDIATE", "SOLO", "CLOSED", false, 1,
            null, null, null,
            now.minus(Duration.ofDays(76)), now.minus(Duration.ofDays(49)), now.minus(Duration.ofDays(19)),
            List.of("braille", "nemeth", "transcribers"),
            List.of(skills.get("javascript"), skills.get("accessibility-wcag"), skills.get("technical-writing")),
            44
        );
        seedCompletedSolution(
            chClosed5, "40-Cell Guild", b2, b7, orgLeadEdu,
            "Offline .brf Margin & Orphan Page Linter",
            "Scanned 180-page district algebra workbooks in 0.4 seconds before embossing, catching 14 pagination defects without cloud uploads.",
            "Confirmed by two certified district braille transcribers against production Romeo Attache embosser runs.",
            "Treating Nemeth math block indicators separately avoided false positives on long fraction lines.",
            "Add Grade 2 UEB contraction table hints.",
            "https://cedarvalley.example.edu/solutions/brf-lint",
            "EVIDENCE_ATTACHED",
            List.of(
                new MetricSeed("Pre-Emboss Defects Caught", "14", "issues/book", "Discovered post-print", "Audited 3 district algebra `.brf` volumes", "https://cedarvalley.example.edu/evidence/brf-audit", "EVIDENCE_ATTACHED")
            ),
            now.minus(Duration.ofDays(18))
        );

        Challenge chClosed6 = saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("sustainability"),
            "rural-well-nitrate-strip-colorimeter",
            "Card-Calibrated Camera Reader for Rural Well Nitrate Test Strips",
            "Remove shade and sunset white-balance guesswork when rural well owners photograph $1 colorimetric nitrate test strips.",
            "Volunteers reading paper test strips under barn bulbs vs overcast skies regularly misclassify 10 ppm EPA nitrate thresholds.",
            "Color-chart calibration pipeline correcting phone photos against printed 6-patch reference cards.",
            "Outputs explicit uncertainty ranges rather than false clinical pass/fail claims.",
            "Color correction script, printable gray/color reference card PDF, and spectrophotometer test curve.",
            "Completed cohort.",
            "ADVANCED", "TEAM", "CLOSED", false, 3,
            "Watershed Citizen Science Prize", "USD", 280000L,
            now.minus(Duration.ofDays(120)), now.minus(Duration.ofDays(84)), now.minus(Duration.ofDays(31)),
            List.of("well-water", "colorimetry", "citizen-science"),
            List.of(skills.get("python"), skills.get("data-analysis"), skills.get("domain-research")),
            55
        );
        seedCompletedSolution(
            chClosed6, "Santiam Basin Volunteers", b3, b4, orgLeadWater,
            "White-Balance Calibrated Nitrate Strip Reader",
            "Achieved +-2.1 ppm mean error against bench spectrophotometry across 60 well-water samples photographed under mixed outdoor and barn lighting.",
            "Cross-checked against Oregon lab HACH DR3900 spectrophotometer across 60 rural domestic well samples.",
            "Matte laser-printed reference cards prevented specular phone-flash glare that skewed smartphone AWB.",
            "Extend reference swatches to fluoride and iron strips.",
            "https://willamettewater.example.org/solutions/nitrate-card",
            "PLATFORM_VERIFIED",
            List.of(
                new MetricSeed("Mean Nitrate Calibration Error", "2.1", "ppm", "+-8.5 ppm visual estimate", "60 paired strip vs lab spec tests", "https://willamettewater.example.org/evidence/nitrate-spec", "PLATFORM_VERIFIED")
            ),
            now.minus(Duration.ofDays(30))
        );

        // 5. Two PENDING_REVIEW & Two DRAFT Challenges for Governance / Dashboard Demos
        saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("public-services"),
            "neighborhood-cooling-center-capacity-board",
            "Summer Cooling Center Real-Time Seat & Transit Capacity Board",
            "Let public libraries and community halls broadcast available air-conditioned seats during heat warnings under 100 KB per load.",
            "During three-day summer heat spikes, older residents ride buses across town only to find neighborhood cooling rooms already at fire capacity.",
            "High-contrast public capacity board with 1-click librarian headcount updates.",
            "Must load cleanly under 100 KB on prepaid phones; WCAG AAA contrast.",
            "Public board, librarian PIN view, and mobile stress-test summary.",
            "Open to civic web builders.",
            "BEGINNER", "EITHER", "PENDING_REVIEW", false, 3,
            null, null, null,
            now.minus(Duration.ofDays(1)), now.plus(Duration.ofDays(25)), now.plus(Duration.ofDays(50)),
            List.of("heatwave", "libraries"),
            List.of(skills.get("react"), skills.get("accessibility-wcag")),
            5
        );

        saveChallenge(
            clinicOrg.getId(), orgLeadClinic.getId(), cats.get("accessibility"),
            "prescription-bottle-large-print-instructions",
            "Large-Print Bilingual Medication Timing Chart Generator",
            "Generate tear-off fridge dosing icons for walk-in clinic pharmacists helping elderly patients manage morning/evening pill timing.",
            "Standard 8pt thermal pharmacy labels confuse multi-lingual patients taking four prescriptions with different food schedules.",
            "Offline browser layout tool printing clean visual time-of-day dosing sheets with plain-language warnings.",
            "Strictly stateless — prints directly to browser print CSS without saving patient names.",
            "Print layout builder, pharmacist usability feedback, and language packs.",
            "Designers and frontend builders.",
            "BEGINNER", "EITHER", "PENDING_REVIEW", false, 3,
            null, null, null,
            now.minus(Duration.ofHours(16)), now.plus(Duration.ofDays(29)), now.plus(Duration.ofDays(55)),
            List.of("pharmacy", "large-print", "bilingual"),
            List.of(skills.get("product-design"), skills.get("accessibility-wcag"), skills.get("technical-writing")),
            3
        );

        saveChallenge(
            shelterOrg.getId(), orgLeadHousing.getId(), cats.get("software-systems"),
            "municipal-rfp-clarity-linter-draft",
            "Municipal RFP Boilerplate & Small-Contractor Clarity Linter",
            "Flag contradictory insurance clauses and dense legal jargon in city grant drafts so neighborhood co-ops can actually bid.",
            "Local trades and small software shops skip municipal RFPs because standard templates copy obsolete bonding clauses from bridge contracts.",
            "Transparent deterministic rule set flagging unclear clauses before bid release.",
            "Deterministic ruleset only; explain every flagged phrase inline.",
            "Rule schema, editor preview UI, and annotated city RFP fixtures.",
            "Draft under internal review.",
            "INTERMEDIATE", "TEAM", "DRAFT", false, 4,
            null, null, null,
            now.plus(Duration.ofDays(5)), now.plus(Duration.ofDays(30)), now.plus(Duration.ofDays(75)),
            List.of("procurement", "plain-language"),
            List.of(skills.get("java"), skills.get("technical-writing")),
            0
        );

        saveChallenge(
            waterOrg.getId(), orgLeadWater.getId(), cats.get("sustainability"),
            "irrigation-ditch-seepage-audit-notebook",
            "Unlined Irrigation Canal Seepage Loss Balance Notebook",
            "Track seasonal upstream/downstream weir flow deltas across 40 miles of farm ditches to target concrete lining repairs.",
            "Irrigation boards need clear water-loss estimates before committing annual lining budgets.",
            "Reproducible Python/SQL water-balance workbook with weir rating curves.",
            "Transparent calculations matching USGS gauging tables.",
            "Workbook, sample gauge CSVs, and annual repair ranking table.",
            "Draft brief.",
            "INTERMEDIATE", "SOLO", "DRAFT", false, 1,
            null, null, null,
            now.plus(Duration.ofDays(7)), now.plus(Duration.ofDays(36)), now.plus(Duration.ofDays(78)),
            List.of("irrigation", "water-balance"),
            List.of(skills.get("python"), skills.get("data-analysis")),
            0
        );

        // 6. Rich Application Triage Funnel on ch1 (powers OrgDashboard Recharts Funnel!) & ch5 clarification demo for Maya
        saveApplication(ch1.getId(), b3.getId(), "SUBMITTED",
            "Built county hydrology sync scripts and can design idempotent batch merge benchmarks.",
            "4 years Python/PostgreSQL telemetry pipelines", "Conflict-merge load test suite", "18 hrs/wk", null);
        saveApplication(ch1.getId(), b4.getId(), "SUBMITTED",
            "Can test offline browser synchronization behavior on constrained Android field hardware.",
            "Embedded offline queue design", "Hardware blackout test rig", "12 hrs/wk", null);
        saveApplication(ch1.getId(), b7.getId(), "UNDER_REVIEW",
            "I write plain-language shelter check-in cards used by volunteer intake teams in Vermont.",
            "Co-authored regional winter shelter manuals", "Volunteer quick-start guide & desk copy", "14 hrs/wk",
            "Can your printed intake cue cards work cleanly when tablets switch between English and Spanish?");
        saveApplication(ch1.getId(), b5.getId(), "UNDER_REVIEW",
            "Shadowed overnight shelter check-ins in Chicago and want to streamline the 30-second bed assignment screen.",
            "Civic service design across 4 shelters", "Mobile-first intake layout & field observation check", "12 hrs/wk",
            "Are volunteers using landscape tablets or shared phones at the intake table?");
        saveApplication(ch1.getId(), b8.getId(), "SHORTLISTED",
            "Built PostgreSQL upsert queues and want to help benchmark sync latency under 500 queued check-ins.",
            "Municipal SQL pipeline performance tuning", "IndexedDB-to-Postgres merge benchmark", "10 hrs/wk", null);
        saveApplication(ch2.getId(), b3.getId(), "REJECTED",
            "Happy to help graph turbidity spikes once the first hardware prototypes start recording field CSVs.",
            "Turbidity regression analysis", "Calibration spreadsheet", "12 hrs/wk", null);
        saveApplication(ch1.getId(), orgLeadCold.getId(), "REJECTED",
            "Interested in testing hardware barcode readers with the tablet intake screen.",
            "Warehouse scanner integration", "Scanner compatibility check", "6 hrs/wk", null);

        // Give Maya an active UNDER_REVIEW application with unanswered clarificationPrompt so her Dashboard surfaces it!
        saveApplication(ch5.getId(), b1.getId(), "UNDER_REVIEW",
            "Have built anonymized municipal CSV sanitizers in Java/PostgreSQL that strip owner contact fields before persistence.",
            "Led 2 city housing permit reporting integrations", "Java stream sanitizer & stage latency SQL view", "10 hrs/wk",
            "How would your CSV ingest pipeline detect custom municipal column aliases containing applicant street names?");

        // Accepted applications for Workspace 1 (ch1)
        saveApplication(ch1.getId(), b1.getId(), "ACCEPTED", "Leading backend sync architecture and team coordination.", "Java/PostgreSQL civic systems", "Sync API & offline ledger", "24 hrs/wk", null);
        saveApplication(ch1.getId(), b2.getId(), "ACCEPTED", "Building keyboard-accessible shelter intake forms.", "WCAG 2.2 civic forms", "Offline UI & contrast checks", "20 hrs/wk", null);
        saveApplication(ch1.getId(), b6.getId(), "ACCEPTED", "Reviewing shift-key IndexedDB encryption and export sanitization.", "AppSec & browser threat modeling", "Security review & CSV escaping", "15 hrs/wk", null);

        // 7. Three Active Multi-Stage Workspaces!
        // Workspace 1: Gym Floor Intake Crew (ch1) — Active tasks across all columns, ADRs, research, v1 REVISION_REQUESTED + v2 SUBMITTED ready to evaluate live!
        Team team1 = new Team(UUID.randomUUID(), ch1.getId(), "Gym Floor Intake Crew",
            "Building conflict-safe offline tablet intake and zero-leak CSV sync for storm shelters.", b1.getId(), 5, "SYN-CIVIC01");
        teamRepository.save(team1);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b1.getId(), "TEAM_LEAD", "Sync API & Team Coordination"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b2.getId(), "CONTRIBUTOR", "Accessible Offline Intake UI"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b6.getId(), "CONTRIBUTOR", "Threat Modeling & Encryption"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), orgLeadEdu.getId(), "MENTOR", "Field Usability Advisor"));

        Workspace ws1 = new Workspace(UUID.randomUUID(), ch1.getId(), team1.getId(), "Gym Floor Intake Crew Workspace");
        workspaceRepository.save(ws1);
        assignmentRepository.save(new EvaluatorAssignment(UUID.randomUUID(), ch1.getId(), ws1.getId(), orgLeadHousing.getId(), orgLeadHousing.getId()));

        Milestone m1 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 1: Offline Envelope & Threat Boundary",
            "Lock event schema and shared-tablet encryption model before UI buildout.", now.plus(Duration.ofDays(7)), 0, b1.getId());
        m1.setStatus("COMPLETED");
        Milestone m2 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 2: Accessible Intake Desk & Sync",
            "Deliver WCAG 2.2 AA form and conflict-safe batch reconciliation.", now.plus(Duration.ofDays(21)), 1, b1.getId());
        m2.setStatus("IN_PROGRESS");
        Milestone m3 = new Milestone(UUID.randomUUID(), ws1.getId(), "Milestone 3: Shelter Drill Load & CSV Audit",
            "Replay 500 concurrent intake records on throttled 2G profiles.", now.plus(Duration.ofDays(38)), 2, b1.getId());
        milestoneRepository.saveAll(List.of(m1, m2, m3));

        Task t1 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Finalize idempotent check-in JSON envelope",
            "Include per-tablet sequence IDs so duplicate reconnect retries never create ghost cots.", "HIGH", b1.getId(), now.minus(Duration.ofDays(2)), List.of("backend", "sync"), b1.getId());
        t1.setStatus("DONE");
        Task t2 = new Task(UUID.randomUUID(), ws1.getId(), m1.getId(), "Verify shared-tablet shift key wipe on sign-out",
            "Confirm IndexedDB ciphertext becomes unreadable immediately after volunteer shift lock.", "URGENT", b6.getId(), now.minus(Duration.ofDays(1)), List.of("security"), b6.getId());
        t2.setStatus("DONE");
        Task t3 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Add keyboard shortcuts & pending-sync counter badge",
            "Volunteers under fluorescent gym lighting need high-contrast queued record count.", "HIGH", b2.getId(), now.plus(Duration.ofDays(6)), List.of("frontend", "a11y"), b2.getId());
        t3.setStatus("IN_PROGRESS");
        Task t4 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Test bed-allocation race handling on concurrent sync",
            "Merge two shelters assigning cots offline simultaneously without dropping notes.", "HIGH", b1.getId(), now.plus(Duration.ofDays(9)), List.of("backend"), b1.getId());
        t4.setStatus("IN_REVIEW");
        Task t5 = new Task(UUID.randomUUID(), ws1.getId(), m2.getId(), "Print 1-page laminated shelter desk cheat sheet",
            "Check readable font size and offline recovery instructions at shift desk.", "MEDIUM", b2.getId(), now.plus(Duration.ofDays(12)), List.of("docs"), b1.getId());
        t5.setStatus("TODO");
        Task t6 = new Task(UUID.randomUUID(), ws1.getId(), m3.getId(), "Sanitize municipal CSV export against formula prefixes",
            "Escape =/+/-/@ prefixes cleanly before LibreOffice Calc or Excel import.", "MEDIUM", b6.getId(), now.plus(Duration.ofDays(20)), List.of("security", "export"), b6.getId());
        t6.setStatus("BLOCKED");
        taskRepository.saveAll(List.of(t1, t2, t3, t4, t5, t6));

        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b1.getId(), null,
            "Wrapped up the batch merge tests this morning. @arjun-deshmukh can we simplify the offline badge wording so shift leads don't wonder if rows are lost?"));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), null, b2.getId(), null,
            "Updated it @maya-krishnan — now reads '12 queued locally on tablet' with 4.5:1+ contrast and full keyboard shortcut hints."));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws1.getId(), t3.getId(), b6.getId(), null,
            "Checked shift-key teardown under Chrome DevTools: IndexedDB wrapper keys wipe cleanly on volunteer timeout or manual lock."));

        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "Portland Winter Shelter Drill Timing Log (Feb 2026)", "https://metrokinghousing.example.gov/drills/feb-2026", null,
            "Field notes from three gymnasium storm drills showing where volunteers got stuck typing cot numbers.", "INTERVIEW",
            List.of("field-research", "intake"), "Keep average check-in screen under 40 seconds with keyboard Tab flow.", b2.getId()));
        researchRepository.save(new ResearchItem(UUID.randomUUID(), ws1.getId(),
            "OWASP HTML5 Local Storage & Client Crypto Guidelines", "https://cheatsheetseries.owasp.org", null,
            "Security constraints for wrapping temporary shift data in browser IndexedDB on shared tablets.", "STANDARD",
            List.of("security", "indexeddb"), "Informed ADR-002 key rotation across shift turnovers.", b6.getId()));

        UUID dec1Id = UUID.randomUUID();
        UUID dec2Id = UUID.randomUUID();
        DecisionRecord dec2 = new DecisionRecord(dec2Id, ws1.getId(),
            "ADR-002: Wrap Offline Queue in Shift-Scoped WebCrypto IndexedDB",
            "Shared Android shelter tablets stay powered on across back-to-back volunteer shifts.",
            "Encrypt queued shelter check-in payloads using WebCrypto AES-GCM derived per volunteer shift token, wiping the key in memory on shift sign-out.",
            "Plain IndexedDB rows vs shift-scoped WebCrypto AES-GCM wrapper.",
            "Requires only ~25 lines of WebCrypto helper code while closing cross-shift PII inspection risk.",
            "ACCEPTED", b6.getId());
        decisionRepository.saveAndFlush(dec2);

        DecisionRecord dec1 = new DecisionRecord(dec1Id, ws1.getId(),
            "ADR-001: Client Offline Persistence Format",
            "Intake tablets go offline for up to 12 hours during fiber outages.",
            "Initial spike stored JSON arrays in window.localStorage.",
            "IndexedDB transaction store vs localStorage JSON strings.",
            "localStorage 5 MB cap and synchronous serialization cause UI stutters beyond 150 queued guests.",
            "ACCEPTED", b1.getId());
        dec1.markSupersededBy(dec2Id);
        decisionRepository.saveAndFlush(dec1);

        // Version 1 revision loop + Version 2 SUBMITTED awaiting live scoring in Evaluation tab!
        Submission ws1Sub1 = new Submission(UUID.randomUUID(), ws1.getId(), ch1.getId(), 1, b1.getId(),
            "Release v1 — Sync Engine & Offline Intake Alpha",
            "Initial prototype with offline IndexedDB queue, Spring merge controller, and municipal CSV export.",
            "https://metrokinghousing.example.gov/staging/intake-v1", "https://github.com/maya-k-demo/shelter-ledger",
            "REVISION_REQUESTED", false, null);
        ws1Sub1.setFinalOutcome("NEEDS_REVISION");
        ws1Sub1.setFinalDecisionNote("Add automated test proving expired volunteer keys wipe queued shift data cleanly.");
        submissionRepository.save(ws1Sub1);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub1.getId(), "PROTOTYPE", "Intake v1 Build", "Alpha build & sync API", "https://metrokinghousing.example.gov/staging/intake-v1", null));

        Submission ws1Sub2 = new Submission(UUID.randomUUID(), ws1.getId(), ch1.getId(), 2, b1.getId(),
            "Release v2 — WebCrypto Shift Wipe & CSV Sanitizer",
            "Addressed v1 revision request: added WebCrypto AES-GCM per-shift teardown unit tests, voiceover shortcut verification, and CSV formula escaping.",
            "https://metrokinghousing.example.gov/staging/intake-v2", "https://github.com/maya-k-demo/shelter-ledger",
            "RESUBMITTED", false, null);
        submissionRepository.save(ws1Sub2);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub2.getId(), "REPOSITORY", "Signed Git Release v2", "Includes conflict merge & key wipe suite", "https://github.com/maya-k-demo/shelter-ledger", null));

        // Workspace 2 (ch4 Bus Stop Shade Map): FINALIZED + ACCEPTED, ready to Graduate live in Impact tab during presentation!
        saveApplication(ch4.getId(), b3.getId(), "ACCEPTED", "Familiar with county tree-inventory CSVs and GTFS spatial joins.", "Transit GIS pipelines", "Priority index & GeoJSON export", "18 hrs/wk", null);
        saveApplication(ch4.getId(), b8.getId(), "ACCEPTED", "Can optimize PostgreSQL stop-to-canopy buffer queries.", "PostGIS joins & benchmarks", "SQL exposure index", "10 hrs/wk", null);
        Team team2 = new Team(UUID.randomUUID(), ch4.getId(), "Eastside Canopy Mapping",
            "Inspectable tree-shade priority scores for high-heat concrete bus stops.", b3.getId(), 3, "SYN-HEAT04");
        teamRepository.save(team2);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b3.getId(), "TEAM_LEAD", "Hydrology & GIS Priority Scoring"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b8.getId(), "CONTRIBUTOR", "PostgreSQL Spatial Joins"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b1.getId(), "CONTRIBUTOR", "API & Neighborhood Export Review"));

        Workspace ws2 = new Workspace(UUID.randomUUID(), ch4.getId(), team2.getId(), "Eastside Canopy Mapping Workspace");
        workspaceRepository.save(ws2);
        assignmentRepository.save(new EvaluatorAssignment(UUID.randomUUID(), ch4.getId(), ws2.getId(), orgLeadTransit.getId(), orgLeadTransit.getId()));

        Milestone ws2m1 = new Milestone(UUID.randomUUID(), ws2.getId(), "GTFS & Urban Tree Join Validation",
            "Cross-check shade scores against July 95F transit boarding stops.", now.minus(Duration.ofDays(3)), 0, b3.getId());
        ws2m1.setStatus("COMPLETED");
        milestoneRepository.save(ws2m1);
        Task ws2t1 = new Task(UUID.randomUUID(), ws2.getId(), ws2m1.getId(), "Publish explainable weight notebook & GeoJSON",
            "Verify every neighborhood council rep can adjust shade/elderly weights cleanly.", "HIGH", b3.getId(), now.minus(Duration.ofDays(2)), List.of("gis", "open-data"), b3.getId());
        ws2t1.setStatus("DONE");
        taskRepository.save(ws2t1);

        Submission ws2Sub = new Submission(UUID.randomUUID(), ws2.getId(), ch4.getId(), 1, b3.getId(),
            "Stop Shade Deficit Ranking v1",
            "Completed reproducible Python + PostgreSQL script scoring 1,140 municipal bus stops against street-tree canopy buffers and summer boarding volumes.",
            "https://eastporttransit.example.org/demos/shade-map", "https://github.com/sofia-alvarez-demo/bus-shade-priority",
            "FINALIZED", false, null);
        ws2Sub.setFinalOutcome("ACCEPTED");
        ws2Sub.setFinalDecisionNote("Verified against summer ridership counts and approved by Forestry & Transit planners; ready for public registry publication.");
        ws2Sub.setFinalizedBy(orgLeadTransit.getId());
        ws2Sub.setFinalizedAt(now.minus(Duration.ofDays(1)));
        submissionRepository.save(ws2Sub);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws2Sub.getId(), "REPORT", "Methodology & GeoJSON Export", "1,140 scored transit stops", "https://eastporttransit.example.org/demos/shade-map", null));

        List<EvaluationCriterion> ch4Criteria = criterionRepository.findByChallengeIdOrderBySortOrderAsc(ch4.getId());
        Evaluation ws2Eval = new Evaluation(UUID.randomUUID(), ws2Sub.getId(), orgLeadTransit.getId(), new BigDecimal("93.25"),
            "Clear non-opaque weighting formula; city forestry crews already used top 40 priority stops for autumn planting.", true, "ACCEPT");
        evaluationRepository.save(ws2Eval);
        for (EvaluationCriterion c : ch4Criteria) {
            scoreRepository.save(new EvaluationScore(UUID.randomUUID(), ws2Eval.getId(), c.getId(), 9, "Verified directly against summer GTFS boards."));
        }

        // Workspace 3 (ch9 Food Pantry Cooler Logger): Active hardware workspace
        saveApplication(ch9.getId(), b4.getId(), "ACCEPTED", "Designed DS18B20 temperature loggers with local buzzer relays.", "Embedded sensors & KiCad", "Firmware & wiring guide", "22 hrs/wk", null);
        saveApplication(ch9.getId(), b5.getId(), "ACCEPTED", "Can design laminated pantry volunteer alarm-check cards.", "Service documentation", "Setup card & UI labels", "12 hrs/wk", null);
        Team team3 = new Team(UUID.randomUUID(), ch9.getId(), "Pantry Cooler Bench",
            "Building a $25 walk-in cooler alarm logger with zero cloud lock-in.", b4.getId(), 3, "SYN-COOL09");
        teamRepository.save(team3);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b4.getId(), "TEAM_LEAD", "ESP32 Firmware & Sensor Probe"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b5.getId(), "CONTRIBUTOR", "Pantry Hallway Setup Guide"));

        Workspace ws3 = new Workspace(UUID.randomUUID(), ch9.getId(), team3.getId(), "Pantry Cooler Bench Workspace");
        workspaceRepository.save(ws3);
        Milestone ws3m1 = new Milestone(UUID.randomUUID(), ws3.getId(), "Dual-Probe Breadboard & Hysteresis Alarm",
            "Prevent false buzzer alarms during normal 20-minute defrost cycles.", now.plus(Duration.ofDays(12)), 0, b4.getId());
        ws3m1.setStatus("IN_PROGRESS");
        milestoneRepository.save(ws3m1);
        Task ws3t1 = new Task(UUID.randomUUID(), ws3.getId(), ws3m1.getId(), "Add 30-minute defrost hysteresis window before buzzer trigger",
            "Verified normal defrost cycle hits 43F for ~18 minutes twice daily.", "HIGH", b4.getId(), now.plus(Duration.ofDays(5)), List.of("firmware"), b4.getId());
        ws3t1.setStatus("IN_PROGRESS");
        Task ws3t2 = new Task(UUID.randomUUID(), ws3.getId(), ws3m1.getId(), "Draft 1-page refrigerator door troubleshooting poster",
            "Include phone number tree and silence-switch reset instructions.", "MEDIUM", b5.getId(), now.plus(Duration.ofDays(9)), List.of("docs"), b4.getId());
        ws3t2.setStatus("TODO");
        taskRepository.saveAll(List.of(ws3t1, ws3t2));
        commentRepository.save(new TaskComment(UUID.randomUUID(), ws3.getId(), null, b4.getId(), null,
            "Bench capture from Pantry #2 shows normal defrost peaks at 42.8F for 17 minutes, so 30-minute threshold eliminates nuisance alarms."));

        // 8. Moderation Reports & Notifications in interactive Dev mode
        if (interactiveDevMode) {
            Report openReport = new Report(
                UUID.randomUUID(), b3.getId(), "CHALLENGE", ch7.getId(),
                "Verify volunteer mobile numbers remain hidden between clinics",
                "Please confirm coordinator roster exports do not distribute volunteer personal phone digits in shared PDFs."
            );
            Report appealedReport = new Report(
                UUID.randomUUID(), b6.getId(), "CHALLENGE", ch2.getId(),
                "LoRaWAN duty-cycle frequency region clarification",
                "Clarify 915 MHz US915 sub-band channels so regional hardware builders don't transmit on wrong ISM bands."
            );
            appealedReport.appeal("Added explicit US915 Sub-band 2 LoRaWAN note in engineering deliverables.");
            reportRepository.saveAll(List.of(openReport, appealedReport));

            notificationRepository.save(new Notification(
                UUID.randomUUID(), b1.getId(), "WORKSPACE_ACTIVITY",
                "Release v2 submitted for evaluation",
                "Gym Floor Intake Crew submitted Release v2 against Emergency Shelter Intake.",
                "/workspaces/" + ws1.getId() + "?tab=evaluation",
                Map.of("workspaceId", ws1.getId().toString())
            ));
            notificationRepository.save(new Notification(
                UUID.randomUUID(), b1.getId(), "APPLICATIONS",
                "Clarification requested on ADU Permit Analyzer",
                "Rachel Morales asked about custom municipal column aliases in your CSV sanitizer proposal.",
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
        p.setPortfolioLinks(List.of(new PortfolioLink(linkLabel, linkUrl)));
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
        ch.setBackgroundContext("Published with explicit rubric weights, technical constraints, and verification goals before team onboarding.");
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
            solTitle + " — Final Release", outcomeSummary, demoUrl, demoUrl + "/repo",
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
