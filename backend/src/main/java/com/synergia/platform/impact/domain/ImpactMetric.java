package com.synergia.platform.impact.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "impact_metrics")
public class ImpactMetric {

    @Id
    private UUID id;

    @Column(name = "solution_id", nullable = false)
    private UUID solutionId;

    @Column(name = "metric_name", nullable = false, length = 120)
    private String metricName;

    @Column(name = "metric_value", nullable = false, length = 80)
    private String metricValue;

    @Column(nullable = false, length = 48)
    private String unit;

    @Column(name = "baseline_value", length = 80)
    private String baselineValue;

    @Column(name = "measurement_method", nullable = false, length = 300)
    private String measurementMethod;

    @Column(name = "evidence_url", length = 1024)
    private String evidenceUrl;

    @Column(name = "verification_status", nullable = false, length = 32)
    private String verificationStatus = "SELF_REPORTED";

    @Column(name = "confirmed_by")
    private UUID confirmedBy;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ImpactMetric() {}

    public ImpactMetric(
        UUID id,
        UUID solutionId,
        String metricName,
        String metricValue,
        String unit,
        String baselineValue,
        String measurementMethod,
        String evidenceUrl,
        String verificationStatus
    ) {
        this.id = id;
        this.solutionId = solutionId;
        this.metricName = metricName;
        this.metricValue = metricValue;
        this.unit = unit;
        this.baselineValue = baselineValue;
        this.measurementMethod = measurementMethod;
        this.evidenceUrl = evidenceUrl;
        this.verificationStatus = verificationStatus != null ? verificationStatus : "SELF_REPORTED";
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getSolutionId() { return solutionId; }
    public String getMetricName() { return metricName; }
    public String getMetricValue() { return metricValue; }
    public String getUnit() { return unit; }
    public String getBaselineValue() { return baselineValue; }
    public String getMeasurementMethod() { return measurementMethod; }
    public String getEvidenceUrl() { return evidenceUrl; }
    public String getVerificationStatus() { return verificationStatus; }
    public UUID getConfirmedBy() { return confirmedBy; }
    public Instant getConfirmedAt() { return confirmedAt; }
    public void updateVerification(String status, UUID actorId) {
        this.verificationStatus = status;
        this.confirmedBy = actorId;
        this.confirmedAt = Instant.now();
    }
}
