
package com.jobi.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "applications",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_application_worker_job_offer",
            columnNames = {"worker_id", "job_offer_id"}
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Application {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "worker_id", nullable = false)
    private WorkerProfile worker;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_offer_id", nullable = false)
    private JobOffer jobOffer;

    @Column(name = "message", columnDefinition = "TEXT")
    private String message;

    @Column(name = "skills_snapshot", columnDefinition = "TEXT")
    private String skillsSnapshot;

    @Column(name = "experience_snapshot", columnDefinition = "TEXT")
    private String experienceSnapshot;

    @Column(name = "availability_snapshot", length = 100)
    private String availabilitySnapshot;

    @OneToOne(mappedBy = "application", fetch = FetchType.LAZY)
    private ApplicationCvDocument cvDocument;

    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @Column(name = "application_date", nullable = false)
    private LocalDateTime applicationDate;

    @PrePersist
    public void beforeSave() {

        if (applicationDate == null) {
            applicationDate = LocalDateTime.now();
        }

        if (status == null) {
            status = "PENDIENTE";
        }
    }
}
