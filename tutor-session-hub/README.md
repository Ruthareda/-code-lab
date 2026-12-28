# Tutor Session Hub

## Project Overview

**Tutor Session Hub** is a backend platform designed to connect high-school and university students in Addis Ababa with peer and verified subject tutors for 1-on-1 study sessions. Currently, students search through scattered group chats to find reliable tutors, check rates, and schedule sessions. This database provides a structured foundation for managing users, academic subjects, tutor-subject listings, and session bookings.

## Planned Features

- Register students and tutors with role-based profiles (`student` or `tutor`).
- Maintain a catalog of academic subjects across high-school and university levels.
- Allow tutors to list the subjects they teach along with their hourly rate in ETB and years of experience.
- Let students book, confirm, complete, or cancel tutoring sessions for a specific subject and tutor.
- View upcoming bookings with joined student, tutor, and subject details.

## Database Design

### Tables

1. **`users`** — Stores both students and tutors (`user_id`, `full_name`, `email`, `role`, optional `phone_number`, `created_at`). Keeping all accounts in one table avoids duplicating login/profile columns across separate tables.
2. **`subjects`** — Stores the catalog of subjects (`subject_id`, `name`, `code`, `level`, `is_active`).
3. **`tutor_subjects`** — Junction table linking tutors (`users`) and `subjects` (`tutor_subject_id`, `tutor_id`, `subject_id`, `hourly_rate_etb`, `experience_years`).
4. **`bookings`** — Stores tutoring session bookings (`booking_id`, `student_id`, `tutor_id`, `subject_id`, `session_date`, `duration_minutes`, `status`, optional `notes`, `created_at`).

### Relationships

- **`users` → `tutor_subjects` (One-to-Many):** One tutor can teach many subjects.
- **`subjects` → `tutor_subjects` (One-to-Many):** One subject can be taught by many tutors. Together, `tutor_subjects` resolves the **Many-to-Many** relationship between tutors and subjects.
- **`users` → `bookings` (One-to-Many, twice):** One student can create many bookings (`student_id`), and one tutor can receive many bookings (`tutor_id`).
- **`subjects` → `bookings` (One-to-Many):** One subject can appear in many bookings (`subject_id`).

```mermaid
erDiagram
    users ||--o{ tutor_subjects : "teaches (tutor_id)"
    subjects ||--o{ tutor_subjects : "offered in (subject_id)"
    users ||--o{ bookings : "books as student (student_id)"
    users ||--o{ bookings : "hosts as tutor (tutor_id)"
    subjects ||--o{ bookings : "booked for (subject_id)"
```

### Constraints & `ON DELETE` Behavior

- **Primary Keys:** Every table uses `INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`.
- **`NOT NULL` & Optional Fields:** Core fields (`full_name`, `email`, `role`, `session_date`, etc.) are `NOT NULL`. Optional fields (`users.phone_number` and `bookings.notes`) allow `NULL`.
- **`UNIQUE`:** Enforced on `users.email`, `subjects.name`, `subjects.code`, and `(tutor_id, subject_id)` in `tutor_subjects` so a tutor cannot list the same subject twice.
- **`DEFAULT`:** `users.created_at` and `bookings.created_at` default to `CURRENT_TIMESTAMP`, `subjects.is_active` defaults to `TRUE`, `tutor_subjects.experience_years` defaults to `0`, `bookings.duration_minutes` defaults to `60`, and `bookings.status` defaults to `'pending'`.
- **`CHECK`:** Enforces valid roles (`'student'`, `'tutor'`), non-blank `full_name`, valid subject levels (`'high_school'`, `'university'`), `hourly_rate_etb > 0`, `experience_years >= 0`, `duration_minutes BETWEEN 30 AND 240`, valid booking statuses, and `chk_different_student_and_tutor` (`student_id <> tutor_id`) so a user cannot book themselves.
- **Delete Rules (`CASCADE` vs. `RESTRICT`):**
  - `tutor_subjects.tutor_id` uses `ON DELETE CASCADE` because a tutor's subject listings have no meaning if their account is removed.
  - `tutor_subjects.subject_id` and all foreign keys in `bookings` use `ON DELETE RESTRICT` so subjects or users with existing bookings cannot be deleted accidentally and orphan historical session records.

## How to Set Up the Database

1. Create a new empty PostgreSQL database (for example, `tutor_session_hub`).
2. Open **pgAdmin Query Tool** or **`psql`** connected to that database.
3. Run `db.sql` to create all tables, keys, and constraints:
   ```bash
   psql -d tutor_session_hub -f db.sql
   ```
4. *(Optional)* Run `seed.sql` to insert sample records and run the example `JOIN` query:
   ```bash
   psql -d tutor_session_hub -f seed.sql
   ```

## Verification

Run the following checks after executing `db.sql` (and `seed.sql`) to verify data integrity:

1. **Valid Insert (`INSERT` into `users` and `bookings`):**
   ```sql
   INSERT INTO users (full_name, email, role)
   VALUES ('Mekdes Alemu', 'mekdes.a@example.com', 'student');
   ```
   *Expected result:* `INSERT 0 1` — succeeds and auto-generates `user_id`, `created_at`, and `NULL` for `phone_number`.

2. **Missing Required Value (`NOT NULL` violation):**
   ```sql
   INSERT INTO users (full_name, email, role)
   VALUES (NULL, 'missing.name@example.com', 'student');
   ```
   *Expected result:* Fails with `ERROR: null value in column "full_name" of relation "users" violates not-null constraint`.

3. **Duplicate Unique Email (`UNIQUE` violation):**
   ```sql
   INSERT INTO users (full_name, email, role)
   VALUES ('Duplicate User', 'abebe.k@example.com', 'student');
   ```
   *Expected result:* Fails with `ERROR: duplicate key value violates unique constraint "users_email_key"`.

4. **Invalid Foreign Key (`FOREIGN KEY` violation):**
   ```sql
   INSERT INTO bookings (student_id, tutor_id, subject_id, session_date)
   VALUES (9999, 2, 1, '2026-12-30');
   ```
   *Expected result:* Fails with `ERROR: insert or update on table "bookings" violates foreign key constraint "bookings_student_id_fkey"`.

5. **Self-Booking Business Rule (`CHECK` violation):**
   ```sql
   INSERT INTO bookings (student_id, tutor_id, subject_id, session_date)
   VALUES (2, 2, 1, '2026-12-30');
   ```
   *Expected result:* Fails with `ERROR: new row for relation "bookings" violates check constraint "chk_different_student_and_tutor"`.

6. **Relational `JOIN` Query (`SELECT` with `JOIN`):**
   Running the `SELECT ... JOIN` query in `seed.sql` returns each booking alongside the student's name, tutor's name, subject name, date, duration, and status.

## Future Development

In the next phase, this schema will power a Node.js and Express REST API using `pg` (`node-postgres`) with endpoints for:
- `GET /api/subjects` and `GET /api/tutors?subject=...`
- `POST /api/users` and `POST /api/tutor-subjects`
- `POST /api/bookings` and `PATCH /api/bookings/:id/status`


