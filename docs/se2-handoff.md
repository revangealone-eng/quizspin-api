# SE2 handoff: building the QuizSpin frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://quizspin-api-revan.onrender.com/api/v1 |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` |
| CORS | Add the address of your frontend to CORS_ORIGINS, separated by commas (for example http://localhost:5173 for local work, plus the deployed address). On Render, change it in the service's Environment tab and redeploy. Requests without an Origin (curl, Postman) always pass. |
| Login | Send POST /auth/login with school_id and password. Keep the `token` from the answer (in memory, or in the browser's storage) and send it on every request as `Authorization: Bearer <token>`. It lasts 1 hour. On a 401 with code INVALID_TOKEN, clear the token and send the user back to the login screen. |
| First request | The free Render server sleeps after 15 minutes without requests and needs about a minute to wake. Show a "waking up the server" message on the first call, and retry GET /health until it answers. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Register and login | POST /auth/register, POST /auth/login, GET /auth/me |
| Host: my question sets | GET /question-sets (with page, limit, q, sort, order), POST /question-sets, PATCH and DELETE /question-sets/{id}, PUT /question-sets/{id}/cover |
| Host: edit questions | GET and POST /question-sets/{id}/questions, PATCH and DELETE /question-sets/{id}/questions/{questionId} |
| Host: control a game | POST /sessions, PATCH /sessions/{code} (status or current_position), GET /sessions/{code}/players |
| Player: join a game | POST /sessions/{code}/players (201 new seat, 200 rejoin), GET /sessions/{code} |
| Player: play | GET /sessions/{code}/question, POST /sessions/{code}/answers |
| Leaderboard | GET /sessions/{code}/leaderboard |
| Admin: accounts | GET /users, PATCH /users/{id}/role |

## Known limits and the SE2 backlog

1. **Pictures vanish on restart.** The free Render plan has no persistent disk, so uploaded covers are lost when the service restarts. Backlog: store covers in an outside file service. Priority: medium.
2. **No live updates.** The frontend must poll GET /sessions/{code}/question and the leaderboard (for example every 2 seconds), because the API has no websockets. Backlog: add server-sent events or websockets. Priority: high for a smooth game.
3. **The host moves the game forward by hand.** The question changes only when the host sends the next current_position, and there is no automatic end of a question when time runs out. Backlog: let the server move on after the time limit. Priority: high.
4. **The free database expires.** It was created on 8 Dec 2026 and is deleted 30 days later. Backlog: move to a paid or new database before SE2 starts, and export the data. Priority: high.
5. **No password reset or email check.** Accounts cannot recover a forgotten password. Backlog: an admin reset route, then email. Priority: low.
6. **Tokens last one hour with no refresh.** Players must log in again. Backlog: refresh tokens. Priority: low.