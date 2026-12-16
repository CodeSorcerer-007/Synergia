package com.synergia.platform.challenge.service;

import com.synergia.platform.challenge.api.ChallengeDtos.EvaluationCriterionInput;
import com.synergia.platform.challenge.repository.ChallengeRepository;
import com.synergia.platform.common.exception.BadRequestException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

/**
 * Pure domain validation and slug helpers for challenge creation and lifecycle checks.
 */
public final class ChallengeValidator {

    private ChallengeValidator() {}

    public static void validateCriteriaWeights(List<EvaluationCriterionInput> criteria) {
        if (criteria == null || criteria.isEmpty()) {
            throw new BadRequestException("INVALID_RUBRIC", "At least one evaluation criterion is required.");
        }
        int total = criteria.stream().mapToInt(c -> c.weightPercent()).sum();
        if (total != 100) {
            throw new BadRequestException(
                "INVALID_RUBRIC",
                "Evaluation criteria weights must sum to exactly 100% (got " + total + "%)."
            );
        }
    }

    public static void validateTimeline(Instant opens, Instant closes, Instant starts, Instant due) {
        if (opens != null && closes != null && !opens.isBefore(closes)) {
            throw new BadRequestException("INVALID_DATES", "Application opening date must be before application closing date.");
        }
        if (closes != null && due != null && closes.isAfter(due)) {
            throw new BadRequestException("INVALID_DATES", "Application closing date must be on or before challenge due date.");
        }
        if (starts != null && due != null && starts.isAfter(due)) {
            throw new BadRequestException("INVALID_DATES", "Challenge start date must be before challenge due date.");
        }
    }

    public static String generateUniqueSlug(String title, ChallengeRepository challengeRepository) {
        String base = title.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-|-$)", "");
        if (base.isBlank()) base = "challenge";
        if (base.length() > 90) base = base.substring(0, 90);
        String candidate = base;
        int n = 1;
        while (challengeRepository.existsBySlug(candidate)) {
            candidate = base + "-" + (++n);
        }
        return candidate;
    }

    public static String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
