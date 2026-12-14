-- Manual, additive migration for jobi_db_v2.
-- Do not run until the database owner has reviewed and approved this script.
-- The migration intentionally does not classify existing offers or delete data.
-- Existing employment_type values remain NULL until each offer is reviewed.

USE jobi_db_v2;

ALTER TABLE job_offers
    ADD COLUMN employment_type VARCHAR(8) NULL
        COMMENT 'FORMAL/INFORMAL; NULL means a historical offer awaiting manual review',
    ADD CONSTRAINT chk_job_offers_employment_type
        CHECK (
            employment_type IS NULL
            OR employment_type IN ('FORMAL', 'INFORMAL')
        );

ALTER TABLE worker_profiles
    ADD COLUMN practical_experience TEXT NULL;

ALTER TABLE applications
    ADD COLUMN skills_snapshot TEXT NULL,
    ADD COLUMN experience_snapshot TEXT NULL,
    ADD COLUMN availability_snapshot VARCHAR(100) NULL;

CREATE TABLE application_cv_documents (
    id BIGINT NOT NULL AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    storage_key VARCHAR(64) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    media_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    sha256 CHAR(64) NOT NULL,
    uploaded_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_application_cv_documents_application
        UNIQUE (application_id),
    CONSTRAINT uk_application_cv_documents_storage_key
        UNIQUE (storage_key),
    CONSTRAINT fk_application_cv_documents_application
        FOREIGN KEY (application_id)
        REFERENCES applications (id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_application_cv_documents_pdf
        CHECK (media_type = 'application/pdf'),
    CONSTRAINT chk_application_cv_documents_size
        CHECK (size_bytes > 0 AND size_bytes <= 5242880)
) ENGINE=InnoDB;

-- Review this list and assign employment_type explicitly using the verified
-- nature of each offer. This script does not perform that classification.
SELECT id, title, employer_id, employment_type
FROM job_offers
WHERE employment_type IS NULL
ORDER BY id;
