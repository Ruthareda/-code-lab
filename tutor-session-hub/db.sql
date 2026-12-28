-- ============================================================
-- Tutor Session Hub — PostgreSQL Database Schema
-- Target: PostgreSQL 15+ (tested on PostgreSQL 17)
-- ============================================================

-- 1. Users: stores both students and tutors in one table so
--    email uniqueness and profile fields are managed centrally.
CREATE TABLE users (
    user_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL CHECK (LENGTH(TRIM(full_name)) > 0),
    email VARCHAR(150) NOT NULL UNIQUE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'tutor')),
    phone_number VARCHAR(20), -- Optional contact number (NULL allowed)
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Subjects: catalog of academic subjects available for tutoring.
CREATE TABLE subjects (
    subject_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    level VARCHAR(30) NOT NULL CHECK (level IN ('high_school', 'university')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. Tutor Subjects (Junction Table): models the many-to-many
--    relationship between tutors and subjects, along with each
--    tutor's hourly rate in ETB and years of experience.
CREATE TABLE tutor_subjects (
    tutor_subject_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tutor_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(subject_id) ON DELETE RESTRICT,
    hourly_rate_etb NUMERIC(8, 2) NOT NULL CHECK (hourly_rate_etb > 0),
    experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
    UNIQUE (tutor_id, subject_id)
);

-- 4. Bookings: records 1-on-1 tutoring sessions between a student
--    and a tutor for a specific subject.
--    ON DELETE RESTRICT preserves booking history if a user or
--    subject is still referenced by past/active sessions.
CREATE TABLE bookings (
    booking_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    tutor_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    subject_id INTEGER NOT NULL REFERENCES subjects(subject_id) ON DELETE RESTRICT,
    session_date DATE NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 30 AND 240),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    notes TEXT, -- Optional session topic or preparation notes (NULL allowed)
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Business rule: a user cannot book a session with themselves
    CONSTRAINT chk_different_student_and_tutor CHECK (student_id <> tutor_id)
);
