# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-08, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Unique number of one saved answer. |
| `player_id` | integer | no |  | FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | The player (seat in a game) who gave this answer. Deleting the player deletes their answers. |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON DELETE RESTRICT; UNIQUE (uq_one_answer_per_question) | The question that was answered. A player can answer each question only once. |
| `submitted_choice` | character varying(1) | no |  | CHECK (ck_answers_submitted_choice) | The letter the player chose: A, B, C or D. |
| `is_correct` | boolean | no | `false` |  | True when the chosen letter matched the question's correct choice. Set by the server. |
| `points_awarded` | integer | no | `0` | CHECK (ck_answers_points_nonnegative) | Points scored by the server from the question's points and the time taken. 0 for a wrong or late answer. |
| `answered_at` | timestamp with time zone | no | `now()` |  | When the server received the answer. |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Unique number of one game. Used inside the database only. |
| `question_set_id` | integer | no |  | FK REFERENCES question_sets(question_set_id) ON DELETE RESTRICT | The question set this game plays. A set that a game used cannot be deleted. |
| `join_code` | character varying(6) | no |  | UNIQUE (game_sessions_join_code_key) | The six-digit code players use to join. It never starts with 0. Made by the server. |
| `status` | character varying(12) | no | `'waiting'` | CHECK (ck_game_sessions_status) | Where the game is: waiting, active or completed. |
| `created_at` | timestamp with time zone | no | `now()` |  | When the host created the game. |
| `started_at` | timestamp with time zone | yes |  |  | When the host started the game. Empty while the game is waiting. |
| `ended_at` | timestamp with time zone | yes |  |  | When the host ended the game. Empty until it is completed. |
| `current_position` | integer | yes |  |  | The number of the question the game is on (1 is the first). Empty until the game starts. |
| `question_started_at` | timestamp with time zone | yes |  |  | When the current question started. The server measures answer time from here. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | PK | Unique number of one seat in one game. |
| `session_id` | integer | no |  | FK REFERENCES game_sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | The game this seat belongs to. |
| `user_id` | integer | no |  | FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | The account that sits here. One account has only one seat per game, so rejoining returns the same seat. |
| `nickname` | character varying(24) | no |  | UNIQUE (uq_player_nickname) | The name shown on the leaderboard, 2 to 24 characters. Unique inside one game. |
| `score` | integer | no | `0` | CHECK (ck_players_score_nonnegative) | Total points of this player in this game. |
| `joined_at` | timestamp with time zone | no | `now()` |  | When the player took the seat. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | PK | Unique number of one question set. |
| `host_id` | integer | no |  | FK REFERENCES users(user_id) ON DELETE RESTRICT | The host who owns the set. Only the owner can read or change it. |
| `title` | character varying(100) | no |  |  | The name of the set, 3 to 100 characters. |
| `description` | text | yes |  |  | An optional note about the set, up to 500 characters. |
| `created_at` | timestamp with time zone | no | `now()` |  | When the set was created. |
| `cover` | character varying(255) | yes |  |  | File name of the cover picture (PNG or JPEG, at most 1 MB), chosen by the server. Empty when there is no cover. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Unique number of one question. Questions are played in this order. |
| `question_set_id` | integer | no |  | FK REFERENCES question_sets(question_set_id) ON DELETE CASCADE | The set this question belongs to. Deleting the set deletes its questions. |
| `question_text` | text | no |  |  | The question that players read. |
| `choice_a` | character varying(255) | no |  |  | The text of choice A. Every question has at least A and B. |
| `choice_b` | character varying(255) | no |  |  | The text of choice B. |
| `choice_c` | character varying(255) | yes |  |  | The text of choice C. Empty when the question has only two choices. |
| `choice_d` | character varying(255) | yes |  |  | The text of choice D. Empty when the question has fewer than four choices. |
| `correct_choice` | character varying(1) | no |  | CHECK (ck_questions_correct_choice) | The one correct letter: A, B, C or D. The chosen letter must have text. Never sent to players. |
| `points` | integer | no | `10` | CHECK (ck_questions_points_positive) | The most points a correct answer can earn. The server lowers it as time passes. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Unique number of one account. |
| `school_id` | character varying(20) | no |  | UNIQUE (users_school_id_key) | The school ID used to log in, like 2099-0001. Unique. |
| `full_name` | character varying(100) | no |  |  | The real name of the account owner. Never shown to other players. |
| `email` | character varying(255) | no |  | UNIQUE (users_email_key) | The email address of the account. Unique. |
| `password_hash` | character varying(255) | no |  |  | The bcrypt hash of the password. The password itself is never stored, and the hash is never sent back. |
| `role` | character varying(10) | no | `'PLAYER'` | CHECK (ck_users_role) | What the account may do: PLAYER, HOST or ADMIN. New accounts are always PLAYER. |
| `created_at` | timestamp with time zone | no | `now()` |  | When the account was created. |

