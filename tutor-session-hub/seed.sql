-- ============================================================
-- Optional Sample Seed Data & Verification Queries
-- Run AFTER db.sql on a fresh database.
-- ============================================================

INSERT INTO users (full_name, email, role, phone_number) VALUES
    ('Abebe Kebede', 'abebe.k@example.com', 'student', '+251911000001'),
    ('Sara Tadesse', 'sara.t@example.com', 'tutor', '+251911000002'),
    ('Dawit Bekele', 'dawit.b@example.com', 'tutor', NULL),
    ('Hanna Girma', 'hanna.g@example.com', 'student', NULL);

INSERT INTO subjects (name, code, level) VALUES
    ('Calculus I', 'MATH101', 'university'),
    ('Data Structures', 'CS201', 'university'),
    ('General Physics', 'PHYS11', 'high_school');

INSERT INTO tutor_subjects (tutor_id, subject_id, hourly_rate_etb, experience_years) VALUES
    (2, 1, 350.00, 2),
    (2, 2, 450.00, 3),
    (3, 3, 250.00, 1);

INSERT INTO bookings (student_id, tutor_id, subject_id, session_date, duration_minutes, status, notes) VALUES
    (1, 2, 1, '2026-12-30', 90, 'confirmed', 'Reviewing derivatives and chain rule'),
    (4, 3, 3, '2026-12-31', 60, 'pending', NULL);

-- Example JOIN query: list upcoming/active bookings with student, tutor, and subject details
SELECT
    b.booking_id,
    s.full_name AS student_name,
    t.full_name AS tutor_name,
    sub.name AS subject_name,
    b.session_date,
    b.duration_minutes,
    b.status
FROM bookings b
JOIN users s ON b.student_id = s.user_id
JOIN users t ON b.tutor_id = t.user_id
JOIN subjects sub ON b.subject_id = sub.subject_id
ORDER BY b.session_date ASC;
