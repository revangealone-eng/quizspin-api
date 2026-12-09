# User guide: QuizSpin API

How each kind of user works with the API. Base URL: https://quizspin-api-revan.onrender.com/api/v1. Every endpoint can be tried in Swagger UI at `/docs/`.

## Players

1. **Create an account.** Send POST /auth/register with school_id (like 2026-0001), full_name, email and a password of 8 to 72 characters with a letter and a number. The answer is 201 with your account. Every new account is a PLAYER, even if you ask for another role. If the school ID or email is already used, you get 409 (SCHOOL_ID_TAKEN or EMAIL_TAKEN). A weak password gives 400.
2. **Log in and keep the token.** Send POST /auth/login with school_id and password. The answer holds a `token`. Send it in every later request as the header `Authorization: Bearer <token>`. The token lasts 1 hour. When it expires you get 401 INVALID_TOKEN, so log in again. A wrong password and an unknown school ID give the same 401 INVALID_CREDENTIALS.
3. **Join a game.** Ask the host for the six-digit code and send POST /sessions/{code}/players with a nickname of 2 to 24 characters. You get 201 and a seat. If you send the request again with the same account, you get 200 and the same seat (a rejoin), with your score kept. You can only take a new seat while the game is waiting (409 SESSION_NOT_JOINABLE after it starts, SESSION_ENDED after it ends, SESSION_FULL when it has no room, NICKNAME_TAKEN when another player uses that name).
4. **Play.** When the host starts the game, send GET /sessions/{code}/question to read the current question. You see the choices A to D and the seconds left, but never the correct answer. Answer with POST /sessions/{code}/answers, sending the question_id and your choice (A, B, C or D). The server measures your time and scores the answer: a quick correct answer earns up to the question's full points, a correct answer at the 20 second limit earns half, and a wrong or late answer earns 0. You can answer each question only once (409 ALREADY_ANSWERED), and only the current question (409 NOT_CURRENT_QUESTION).
5. **See the leaderboard.** Send GET /sessions/{code}/leaderboard (optionally ?limit=). Players with equal scores share a rank, so the ranks can read 1, 2, 2, 4. GET /sessions/{code}/players lists nicknames and scores.

A player has completed the game when they have answered every question in the question set. A late answer is still saved, so it counts toward completing.

## Hosts

1. **Prepare the content.** An admin makes your account a HOST. Create a question set with POST /question-sets (a title of 3 to 100 characters). Add questions with POST /question-sets/{id}/questions: the question text, choices A and B (and optionally C and D), the one correct letter (it must point to a choice that has text), and points. Optionally upload a cover picture with PUT /question-sets/{id}/cover (one PNG or JPEG, at most 1 MB). You can list your sets with paging, a search word and sorting, and read one with ?include=questions. Only you can see or change your sets. Once a game has used a set, its questions are frozen (409 QUESTION_SET_IN_USE).
2. **Start a game and show the code.** Send POST /sessions with your question_set_id. The answer holds the six-digit `code`. Show it to the players so they can join while the game is waiting.
3. **Run the game to the end.** Send PATCH /sessions/{code} with `{ "status": "active" }`. The game starts at question 1 and the clock starts. When players have answered, move on with `{ "current_position": 2 }`, then 3, and so on. You can only go to the next number (409 NOT_NEXT_QUESTION), and not past the last question (409 NO_MORE_QUESTIONS). When you are done, send `{ "status": "completed" }`. Only the host of that game can do this (403 otherwise).

## Admins

Admins manage accounts and roles. GET /users lists every account. PATCH /users/{id}/role with a role of PLAYER, HOST or ADMIN promotes or changes an account, for example to make a player a HOST. An admin cannot change their own role (409 CANNOT_CHANGE_OWN_ROLE). Players and hosts get 403 on these routes. On a new server there are no accounts and no seed data, so the first admin is created at start-up from the settings ADMIN_SCHOOL_ID and ADMIN_PASSWORD, which are typed into the Render dashboard. The password must be at least 12 characters.

## The Library Game Hub

The Hub reads finished games with GET /results and the header `X-Hub-Key`. A missing or wrong key gives 401. The optional `?since=` takes a date and time, such as 2026-12-01T00:00:00Z, and returns only games that ended after it (a bad date gives 400). Each game lists its session_code, started_at, ended_at, every player with school_id, nickname, score and whether they completed it, and a podium of the top 3 ranked players. Players who did not complete the game have no rank.

## When something goes wrong

Every error answers the same shape: `{ "error": { "code": "...", "message": "..." } }`. Read the code to know what to do. The most common ones are:

| Status | Code | What it means |
|---|---|---|
| 400 | VALIDATION_FAILED | A field, the URL or the JSON is not valid. The message says which. |
| 401 | AUTH_REQUIRED | You did not send a token. Log in first. |
| 401 | INVALID_TOKEN | The token is wrong, changed or expired. Log in again. |
| 401 | INVALID_CREDENTIALS | The school ID or password is wrong. |
| 403 | FORBIDDEN | You are logged in, but your role or ownership does not allow this. |
| 404 | SESSION_NOT_FOUND | No game has that code. |
| 409 | SESSION_NOT_ACTIVE | The game is not running, so there is no question and no answers yet. |
| 409 | ALREADY_ANSWERED | You already answered this question. |
| 413 | FILE_TOO_LARGE | The cover picture is over 1 MB. |

The live service sleeps after 15 minutes without requests, so the first request after a pause can take about a minute. Open /health first to wake it.