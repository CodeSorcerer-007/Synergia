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
import com.synergia.platform.common.config.CatalogSeedDefinitions.*;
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
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Loads the structured showcase/dev catalog from {@code classpath:seed/catalog-seed.json}
 * and persists organizations, challenges, workspaces, solutions, and dev-only moderation fixtures.
 */
@Service
public class PlatformCatalogSeedSupport {

    private static final Logger log = LoggerFactory.getLogger(PlatformCatalogSeedSupport.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CATALOG_RESOURCE = "seed/catalog-seed.json";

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
    private final ObjectMapper objectMapper;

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
        this(
            userRepository, profileRepository, skillRepository, userSkillRepository, userInterestRepository,
            organizationRepository, orgMemberRepository, categoryRepository, challengeRepository,
            tagRepository, reqSkillRepository, criterionRepository, applicationRepository, appEventRepository,
            teamRepository, teamMemberRepository, workspaceRepository, milestoneRepository, taskRepository,
            commentRepository, researchRepository, decisionRepository, submissionRepository,
            submissionItemRepository, assignmentRepository, evaluationRepository, scoreRepository,
            solutionRepository, impactMetricRepository, contributionRepository, notificationRepository,
            reportRepository, auditService, passwordEncoder, new ObjectMapper()
        );
    }

    @Autowired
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
        PasswordEncoder passwordEncoder,
        ObjectMapper objectMapper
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
        this.objectMapper = objectMapper;
    }

    @Transactional
    public boolean seedCatalog(boolean interactiveDevMode, String devPassword) {
        if (organizationRepository.count() > 0 || challengeRepository.count() > 0) {
            return false;
        }
        if (interactiveDevMode && userRepository.count() > 0) {
            return false;
        }

        CatalogSeedBundle bundle = loadCatalogBundle();
        String hash = interactiveDevMode
            ? passwordEncoder.encode(devPassword)
            : generateUnloginableShowcaseHash();

        Map<String, Skill> skills = skillRepository.findAll().stream()
            .collect(Collectors.toMap(s -> s.getSlug(), s -> s));
        Map<String, ChallengeCategory> cats = categoryRepository.findAll().stream()
            .collect(Collectors.toMap(c -> c.getSlug(), c -> c));
        Instant now = Instant.now();

        Map<String, User> users = seedUsers(bundle.users(), interactiveDevMode, hash, skills);
        Map<String, Organization> orgs = seedOrganizations(bundle.organizations(), users);
        Map<String, Challenge> challenges = seedChallenges(bundle.challenges(), bundle.fieldContextsBySlug(), orgs, users, cats, skills, now);

        for (SolutionSeedDef sol : bundle.solutions()) {
            seedCompletedSolution(
                challenges.get(sol.challengeKey()),
                sol,
                users.get(sol.leadKey()),
                users.get(sol.contributorKey()),
                users.get(sol.publisherKey()),
                offsetInstant(now, sol.publishedOffsetHours())
            );
        }

        Workspace ws1 = seedApplicationsAndActiveWorkspaces(interactiveDevMode, challenges, users, now);
        seedGovernanceAndAudit(interactiveDevMode, users, challenges, ws1);

        log.info("SYNERGIA catalog dataset initialized cleanly (interactiveDevMode={}).", interactiveDevMode);
        return true;
    }

    CatalogSeedBundle loadCatalogBundle() {
        try (InputStream is = new ClassPathResource(CATALOG_RESOURCE).getInputStream()) {
            return objectMapper.readValue(is, CatalogSeedBundle.class);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to load seed catalog from classpath:" + CATALOG_RESOURCE, ex);
        }
    }

    private Map<String, User> seedUsers(
        List<UserSeedDef> defs,
        boolean interactiveDevMode,
        String hash,
        Map<String, Skill> skills
    ) {
        Map<String, User> map = new LinkedHashMap<>();
        for (UserSeedDef def : defs) {
            if (def.devOnly() && !interactiveDevMode) {
                continue;
            }
            String email = def.devOnly()
                ? def.devEmail()
                : emailFor(interactiveDevMode, def.devEmail(), def.showcasePrefix());
            User saved = saveUser(email, def, hash, skills);
            map.put(def.key(), saved);
        }
        return map;
    }

    private Map<String, Organization> seedOrganizations(List<OrganizationSeedDef> defs, Map<String, User> users) {
        Map<String, Organization> map = new LinkedHashMap<>();
        for (OrganizationSeedDef def : defs) {
            User owner = users.get(def.ownerKey());
            Organization org = saveOrg(def, owner);
            if (def.extraMembers() != null) {
                for (OrgMemberSeedDef member : def.extraMembers()) {
                    User u = users.get(member.userKey());
                    if (u != null) {
                        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), org.getId(), u.getId(), member.role()));
                    }
                }
            }
            map.put(def.key(), org);
        }
        return map;
    }

    private Map<String, Challenge> seedChallenges(
        List<ChallengeSeedDef> defs,
        Map<String, String> fieldContextsBySlug,
        Map<String, Organization> orgs,
        Map<String, User> users,
        Map<String, ChallengeCategory> cats,
        Map<String, Skill> skills,
        Instant now
    ) {
        Map<String, Challenge> map = new LinkedHashMap<>();
        for (ChallengeSeedDef def : defs) {
            Organization org = orgs.get(def.orgKey());
            User creator = users.get(def.creatorKey());
            ChallengeCategory cat = cats.get(def.categorySlug());
            List<Skill> reqSkills = def.requiredSkillSlugs().stream()
                .map(skills::get)
                .filter(Objects::nonNull)
                .toList();
            Challenge saved = saveChallenge(
                org.getId(),
                creator.getId(),
                cat,
                def,
                fieldContextsBySlug != null ? fieldContextsBySlug.get(def.slug()) : null,
                offsetInstant(now, def.opensOffsetHours()),
                offsetInstant(now, def.closesOffsetHours()),
                offsetInstant(now, def.dueOffsetHours()),
                reqSkills
            );
            map.put(def.key(), saved);
        }
        return map;
    }

    private Workspace seedApplicationsAndActiveWorkspaces(
        boolean interactiveDevMode,
        Map<String, Challenge> challenges,
        Map<String, User> users,
        Instant now
    ) {
        Challenge ch1 = challenges.get("ch1");
        Challenge ch2 = challenges.get("ch2");
        Challenge ch4 = challenges.get("ch4");
        Challenge ch5 = challenges.get("ch5");
        Challenge ch9 = challenges.get("ch9");
        User orgLeadHousing = users.get("orgLeadHousing");
        User orgLeadEdu = users.get("orgLeadEdu");
        User orgLeadTransit = users.get("orgLeadTransit");
        User orgLeadCold = users.get("orgLeadCold");
        User b1 = users.get("b1");
        User b2 = users.get("b2");
        User b3 = users.get("b3");
        User b4 = users.get("b4");
        User b5 = users.get("b5");
        User b6 = users.get("b6");
        User b7 = users.get("b7");
        User b8 = users.get("b8");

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

        saveApplication(ch1.getId(), b1.getId(), "ACCEPTED", "Leading backend sync architecture and team coordination.", "Java/PostgreSQL civic systems", "Sync API & offline ledger", "24 hrs/wk", null);
        saveApplication(ch1.getId(), b2.getId(), "ACCEPTED", "Building keyboard-accessible relief shelter intake forms.", "WCAG 2.2 civic forms", "Offline UI & contrast checks", "20 hrs/wk", null);
        saveApplication(ch1.getId(), b6.getId(), "ACCEPTED", "Reviewing shift-key IndexedDB encryption and export sanitization.", "AppSec & browser threat modeling", "Security review & CSV escaping", "15 hrs/wk", null);

        Team team1 = new Team(UUID.randomUUID(), ch1.getId(), "Kochi Relief Camp Crew",
            "Building conflict-safe offline tablet intake and zero-leak CSV sync for monsoon relief camps.",
            b1.getId(), 5, interactiveDevMode ? "SYN-CIVIC01" : null);
        team1.setShowcase(true);
        teamRepository.save(team1);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b1.getId(), "TEAM_LEAD", "Sync API & Team Coordination"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b2.getId(), "CONTRIBUTOR", "Accessible Offline Intake UI"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), b6.getId(), "CONTRIBUTOR", "Threat Modeling & Encryption"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team1.getId(), orgLeadEdu.getId(), "MENTOR", "Field Usability Advisor"));

        Workspace ws1 = new Workspace(UUID.randomUUID(), ch1.getId(), team1.getId(), "Kochi Relief Camp Crew Workspace");
        ws1.setShowcase(true);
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
            null, null, "REVISION_REQUESTED", false, null);
        ws1Sub1.setFinalOutcome("NEEDS_REVISION");
        ws1Sub1.setFinalDecisionNote("Add automated test proving expired volunteer keys wipe queued shift data cleanly.");
        submissionRepository.save(ws1Sub1);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub1.getId(), "PROTOTYPE", "Intake v1 Build", "Alpha build & sync API", null, null));

        Submission ws1Sub2 = new Submission(UUID.randomUUID(), ws1.getId(), ch1.getId(), 2, b1.getId(),
            "Release v2: WebCrypto Shift Wipe & CSV Sanitizer",
            "Addressed v1 revision request: added WebCrypto AES-GCM per-shift teardown unit tests, voiceover shortcut verification, and CSV formula escaping.",
            null, null, "RESUBMITTED", false, null);
        submissionRepository.save(ws1Sub2);
        submissionItemRepository.save(new SubmissionItem(UUID.randomUUID(), ws1Sub2.getId(), "REPOSITORY", "Signed Git Release v2", "Includes conflict merge & key wipe suite", null, null));

        // Workspace 2 (ch4 Bus Stop Shade Map): FINALIZED + ACCEPTED
        saveApplication(ch4.getId(), b3.getId(), "ACCEPTED", "Familiar with ward tree-census CSVs and GTFS spatial joins.", "Transit GIS pipelines", "Priority index & GeoJSON export", "18 hrs/wk", null);
        saveApplication(ch4.getId(), b8.getId(), "ACCEPTED", "Can optimize PostgreSQL stop-to-canopy buffer queries.", "PostGIS joins & benchmarks", "SQL exposure index", "10 hrs/wk", null);
        Team team2 = new Team(UUID.randomUUID(), ch4.getId(), "Bengaluru Shade Mapping",
            "Inspectable tree-shade priority scores for high-heat concrete bus bays.",
            b3.getId(), 3, interactiveDevMode ? "SYN-HEAT04" : null);
        team2.setShowcase(true);
        teamRepository.save(team2);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b3.getId(), "TEAM_LEAD", "Hydrology & GIS Priority Scoring"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b8.getId(), "CONTRIBUTOR", "PostgreSQL Spatial Joins"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team2.getId(), b1.getId(), "CONTRIBUTOR", "API & Ward Export Review"));

        Workspace ws2 = new Workspace(UUID.randomUUID(), ch4.getId(), team2.getId(), "Bengaluru Shade Mapping Workspace");
        ws2.setShowcase(true);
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
            null, null, "FINALIZED", false, null);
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
            "Building a ₹2,000 milk chiller alarm logger with zero cloud lock-in.",
            b4.getId(), 3, interactiveDevMode ? "SYN-COOL09" : null);
        team3.setShowcase(true);
        teamRepository.save(team3);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b4.getId(), "TEAM_LEAD", "ESP32 Firmware & Sensor Probe"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team3.getId(), b5.getId(), "CONTRIBUTOR", "Co-op Hallway Setup Guide"));

        Workspace ws3 = new Workspace(UUID.randomUUID(), ch9.getId(), team3.getId(), "Punjab Chiller Bench Workspace");
        ws3.setShowcase(true);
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

        return ws1;
    }

    private void seedGovernanceAndAudit(
        boolean interactiveDevMode,
        Map<String, User> users,
        Map<String, Challenge> challenges,
        Workspace ws1
    ) {
        if (interactiveDevMode) {
            User admin = users.get("admin");
            User b1 = users.get("b1");
            User b2 = users.get("b2");
            User b3 = users.get("b3");
            User b6 = users.get("b6");
            Challenge ch2 = challenges.get("ch2");
            Challenge ch5 = challenges.get("ch5");
            Challenge ch7 = challenges.get("ch7");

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
    }

    private Instant offsetInstant(Instant base, Integer offsetHours) {
        if (offsetHours == null) return null;
        return base.plus(Duration.ofHours(offsetHours));
    }

    private String emailFor(boolean interactiveDevMode, String devEmail, String showcasePrefix) {
        return interactiveDevMode ? devEmail : (showcasePrefix + "@synergia-showcase.invalid");
    }

    private String generateUnloginableShowcaseHash() {
        byte[] randomSecret = new byte[48];
        RANDOM.nextBytes(randomSecret);
        return passwordEncoder.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(randomSecret));
    }

    private User saveUser(String email, UserSeedDef def, String passwordHash, Map<String, Skill> skills) {
        String finalEmail = email.toLowerCase();
        if (userRepository.existsByNormalizedEmail(finalEmail)) {
            finalEmail = UUID.randomUUID().toString().substring(0, 8) + "+" + finalEmail;
        }
        String username = ensureUniqueUsername(def.username());

        UUID id = UUID.randomUUID();
        User u = new User(id, finalEmail, finalEmail, passwordHash, def.role());
        u.setEmailVerified(true);
        u = userRepository.save(u);

        UserProfile p = new UserProfile(u, username, def.displayName());
        p.setHeadline(def.headline());
        p.setBiography(def.biography());
        p.setLocation(def.location());
        p.setTimezone(def.timezone());
        p.setAvailability(def.availability());
        p.setWeeklyHours(def.weeklyHours());
        p.setExperienceLevel(def.experienceLevel());
        p.setPreferredRoles(def.preferredRoles());
        p.setPortfolioLinks(
            def.linkLabel() != null && def.linkUrl() != null ? List.of(new PortfolioLink(def.linkLabel(), def.linkUrl())) : List.of()
        );
        p.setVisibility("PUBLIC");
        profileRepository.save(p);

        for (String interest : def.interests()) {
            userInterestRepository.save(new UserInterest(id, interest));
        }
        for (SkillSeedDef ss : def.skills()) {
            Skill skill = skills.get(ss.skillSlug());
            if (skill != null) {
                userSkillRepository.save(new UserSkill(UUID.randomUUID(), u, skill, ss.proficiency(), ss.years(), ss.note()));
            }
        }
        return u;
    }

    private Organization saveOrg(OrganizationSeedDef def, User owner) {
        String slug = ensureUniqueOrgSlug(def.slug());
        UUID id = UUID.randomUUID();
        Organization org = new Organization(id, def.name(), slug, def.description(), def.orgType(), def.website(), null, "PUBLIC", owner.getId());
        org.setVerificationStatus(def.verificationStatus());
        org.setShowcase(true);
        organizationRepository.save(org);
        orgMemberRepository.save(new OrganizationMember(UUID.randomUUID(), id, owner.getId(), "OWNER"));
        return org;
    }

    private Challenge saveChallenge(
        UUID orgId, UUID creatorId, ChallengeCategory category, ChallengeSeedDef def, String fieldContext,
        Instant opens, Instant closes, Instant due, List<Skill> reqSkills
    ) {
        String slug = ensureUniqueChallengeSlug(def.slug());
        UUID id = UUID.randomUUID();
        Challenge ch = new Challenge(
            id, slug, orgId, creatorId, category, def.title(), def.summary(),
            def.problemStatement(), def.desiredOutcome(), def.deliverables()
        );
        ch.setBackgroundContext(fieldContext);
        ch.setConstraintsText(def.constraints());
        ch.setEligibilityRequirements(def.eligibility());
        ch.setDifficulty(def.difficulty());
        ch.setParticipationMode(def.participationMode());
        ch.setStatus(def.status());
        ch.setBlindEvaluation(def.blindEval());
        ch.setMaxTeamSize(def.maxTeamSize());
        ch.setMaxParticipants(30);
        ch.setRewardDescription(def.rewardDescription());
        ch.setRewardCurrency(def.rewardCurrency());
        ch.setRewardAmountMinor(def.rewardAmountMinor());
        if (def.rewardDescription() != null) {
            ch.setRewardTerms("Grant stipends are arranged directly off-platform by the sponsoring organization upon evaluation acceptance; SYNERGIA handles zero payouts or escrow.");
        }
        ch.setApplicationOpensAt(opens);
        ch.setApplicationClosesAt(closes);
        ch.setDueAt(due);
        if ("PUBLISHED".equals(def.status()) || "CLOSED".equals(def.status())) {
            ch.setPublishedAt(opens != null ? opens : Instant.now());
        }
        if ("CLOSED".equals(def.status())) {
            ch.setClosedAt(due);
        }
        ch.incrementPopularity(def.popularity());
        ch.setShowcase(true);
        challengeRepository.save(ch);

        def.tags().forEach(t -> tagRepository.save(new ChallengeTag(id, t)));
        reqSkills.forEach(s -> reqSkillRepository.save(new ChallengeRequiredSkill(UUID.randomUUID(), id, s, "REQUIRED")));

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
        Challenge ch, SolutionSeedDef solDef, User lead, User contributor, User publisher, Instant publishedAt
    ) {
        Team team = new Team(
            UUID.randomUUID(), ch.getId(), solDef.teamName(),
            "Completed showcase delivery for " + ch.getTitle(),
            lead.getId(), ch.getMaxTeamSize(),
            null
        );
        team.setShowcase(true);
        teamRepository.save(team);
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), lead.getId(), "TEAM_LEAD", "Architecture & Implementation"));
        teamMemberRepository.save(new TeamMember(UUID.randomUUID(), team.getId(), contributor.getId(), "CONTRIBUTOR", "Field Testing & Verification"));

        Workspace ws = new Workspace(UUID.randomUUID(), ch.getId(), team.getId(), solDef.teamName() + " Workspace");
        ws.setStatus("COMPLETED");
        ws.setShowcase(true);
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
            solDef.title() + " — Final Release", solDef.outcomeSummary(), solDef.demoUrl(),
            solDef.demoUrl() != null ? solDef.demoUrl() + "/repo" : null,
            "FINALIZED", false, null
        );
        sub.setFinalOutcome("ACCEPTED");
        sub.setFinalDecisionNote("Accepted cleanly against all three weighted rubric criteria.");
        sub.setFinalizedBy(publisher.getId());
        sub.setFinalizedAt(publishedAt);
        submissionRepository.save(sub);
        submissionItemRepository.save(new SubmissionItem(
            UUID.randomUUID(), sub.getId(), "PROTOTYPE", "Deliverable Repository & Validation Report",
            "Final verified package", solDef.demoUrl(), null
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
            solDef.title(), solDef.outcomeSummary(), solDef.validationNotes(), solDef.lessonsLearned(), solDef.futureWork(),
            solDef.demoUrl(), "PUBLIC", solDef.verificationStatus(), true, lead.getId()
        );
        sol.setShowcase(true);
        if (publishedAt != null) {
            sol.setPublishedAt(publishedAt);
        }
        sol.confirmByPublisher(publisher.getId(), solDef.verificationStatus());
        solutionRepository.save(sol);

        for (MetricSeedDef ms : solDef.metrics()) {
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
            "ACCEPTED_DELIVERABLE", solDef.title(), "Architecture and deliverable package lead", solDef.demoUrl(), "PUBLISHER_CONFIRMED"
        );
        cr1.setShowcase(true);
        cr1.verify("PUBLISHER_CONFIRMED", publisher.getId());
        ContributionRecord cr2 = new ContributionRecord(
            UUID.randomUUID(), contributor.getId(), ws.getId(), ch.getId(),
            "ACCEPTED_DELIVERABLE", solDef.title(), "Field measurements and test evidence verification", solDef.demoUrl(), "PUBLISHER_CONFIRMED"
        );
        cr2.setShowcase(true);
        cr2.verify("PUBLISHER_CONFIRMED", publisher.getId());
        contributionRepository.saveAll(List.of(cr1, cr2));
    }

    private String ensureUniqueUsername(String base) {
        String candidate = base;
        int n = 1;
        while (profileRepository.existsByUsername(candidate)) candidate = base + "-" + (++n);
        return candidate;
    }

    private String ensureUniqueOrgSlug(String base) {
        String candidate = base;
        int n = 1;
        while (organizationRepository.existsBySlug(candidate)) candidate = base + "-" + (++n);
        return candidate;
    }

    private String ensureUniqueChallengeSlug(String base) {
        String candidate = base;
        int n = 1;
        while (challengeRepository.existsBySlug(candidate)) candidate = base + "-" + (++n);
        return candidate;
    }

    private String ensureUniqueSolutionSlug(String base) {
        String candidate = base;
        int n = 1;
        while (solutionRepository.findBySlug(candidate).isPresent()) candidate = base + "-" + (++n);
        return candidate;
    }
}
