# Krikbuzz Live — Database Schema

PostgreSQL is the primary persistent store, managed via SQLAlchemy 2.0 and Alembic migrations (`backend/migrations/versions/0001_initial_schema.py`).

## Tables
- **`users`**: `id`, `name`, `email` (unique indexed), `password_hash` (bcrypt), `role` (`fan` | `admin`), `favorite_team`, `avatar_color`, `created_at`, `updated_at`.
- **`matches`**: `id` (String PK, e.g. `"demo"`), `external_id`, `team_a`, `team_b`, `team_a_code`, `team_b_code`, `venue`, `tournament`, `format`, `overs_limit`, `status`, `current_innings`, `target_runs`, `toss_info`, `result_text`, `playing_xi_json`, `start_time`, `created_at`.
- **`innings`**: `id`, `match_id` (FK -> `matches.id`), `innings_number`, `batting_team`, `bowling_team`, `total_runs`, `wickets`, `legal_balls`, `extras`, `wides`, `no_balls`, `byes`, `leg_byes`, `status`, `ai_summary_json`. Unique constraint on `(match_id, innings_number)`.
- **`balls`**: `id`, `match_id` (FK), `innings_id` (FK), `seq`, `over_number`, `ball_number`, `batter`, `non_striker`, `bowler`, `batter_runs`, `extras`, `extra_type`, `total_runs`, `is_wicket`, `wicket_type`, `dismissed_batter`, `is_legal`, `commentary`, `ai_generated`, `created_at`.
  - **Constraints & Indexes**: `UniqueConstraint("match_id", "seq")` and composite index `ix_balls_match_seq (match_id, seq)` for fast replay queries.
- **`predictions`**: `id`, `user_id` (FK), `match_id` (FK), `innings`, `over_number`, `bucket`, `actual_runs`, `points_awarded`, `status`, `created_at`.
  - **Constraints**: `UniqueConstraint("user_id", "match_id", "innings", "over_number")` enforces one prediction per fan per innings per over.
- **`chat_messages`**: `id`, `user_id` (FK), `match_id` (FK), `message`, `moderation_status`, `created_at`. Indexed on `(match_id, created_at)`.
- **`notifications` & `push_subscriptions`**: Stores user notifications and Web Push VAPID subscriptions.
