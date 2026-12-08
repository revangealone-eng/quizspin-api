# Technical specification: QuizSpin API

Version 1.0.0, SE1 final build. Developer: Revan Gealone (revangealone-eng), BSCS 3-1. Group: Group 7.

## 1. Purpose and scope

QuizSpin is a tournament quiz game for the SorSU Bulan Campus library. Hosts create question sets and start games. Players log in, join a game with a six-digit code, and answer each question against a 20 second clock. The server measures the time and scores every answer, and a leaderboard ranks the players. The Library Game Hub reads the finished games, every player and the podium from GET /results with a Hub key. SE1 covers the backend API: accounts, question bank, gameplay, tests, documentation and deployment. SE2 will add the frontend that calls this API.

## 2. Architecture

![Architecture](diagrams/architecture.png)

One request passes through these steps in order: morgan logs it, helmet adds safe headers, cors checks the origin, express.json reads the body, and the router sends it to the right route file. The Hub endpoints and the docs come first, because they are public. Then currentUser reads the login token and loads the account from the database. In the route file, requireUser checks the role, the validator checks the fields, and validate stops the request with a 400 if a rule failed. The controller calls the service, the service applies the game rules and calls the repository, and the repository talks to the database through the models. Any error is thrown and the error handler turns it into the shared error JSON.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map a URL and verb to its guards, validators and controller. | Contain business rules or SQL. |
| Validators | `src/validators` | Check the shape of the body, URL and query before the controller runs. | Read the database or decide game rules. |
| Controllers | `src/controllers` | Translate between HTTP and the service: read the request, send the status and JSON. | Contain business rules or SQL. |
| Services | `src/services` | Hold the rules of the game: ownership, status changes, scoring, who may do what. | Know about HTTP requests or write SQL. |
| Repositories | `src/repositories` | Run the database queries for one kind of data. | Decide rules or send HTTP answers. |
| Models | `src/models` | Describe each table to Sequelize and how the tables relate. | Contain logic or queries of their own. |

## 3. Data

The database has 6 tables: users, question_sets, questions, game_sessions, players and answers. Every table and column is described in [data-dictionary.md](data-dictionary.md).

![ERD](diagrams/erd.png)

The database enforces many rules by itself, so they hold even if the code has a bug. UNIQUE (user_id, session_id) gives one seat per account per game, and the code ALREADY_JOINED. UNIQUE on nickname inside a game gives NICKNAME_TAKEN. UNIQUE on join_code makes every code different, and the service tries again if a code is taken. UNIQUE (player_id, question_id) gives ALREADY_ANSWERED. CHECK rules limit the status to waiting, active or completed, the role to PLAYER, HOST or ADMIN, a choice to A, B, C or D, and points and scores to not below zero. A foreign key with RESTRICT stops the deletion of a question set that a game used, and the code QUESTION_SET_IN_USE. The map from constraint name to status and code is in `src/errors/constraint-map.js`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Stored only as a bcrypt hash with cost 10 and a random salt. Passwords are 8 to 72 characters with a letter and a number. The hash is hidden by default and never sent back. |
| Login and tokens | POST /auth/login returns a JWT signed with HS256 and JWT_SECRET, valid for 1 hour. It is sent as Authorization: Bearer. A changed, damaged or expired token answers 401 INVALID_TOKEN. The account is read fresh from the database on every request. |
| Roles | PLAYER, HOST and ADMIN. Each route lists the roles that may call it with requireUser. Register always creates a PLAYER, and only an admin can change a role (never their own). |
| Input | Every body, URL and query is checked by express-validator before the controller. Sorting is allowed only on a fixed list of columns, and search words are bound, never glued into SQL. Uploads accept one PNG or JPEG of at most 1 MB with a server-chosen file name. |
| Your game's trust boundary | The server decides the current question, the time and the score. The answer request carries only the question and the choice. The server measures the elapsed time itself and never sends the correct choice to players. |
| Browsers (CORS) | Only the origins in CORS_ORIGINS may read answers in a browser. helmet adds safe headers. CORS does not protect /results, because curl and the Hub send no Origin. |
| The Hub | GET /results needs the X-Hub-Key header with a long random key kept in the environment, never in a file. A missing or wrong key answers 401. |

## 5. Quality

The project has 52 Jest tests in 9 files: unit tests with jest.mock (scoring, answer rules, account rules, ranking) and HTTP tests with supertest (accounts, question bank, a whole game, docs, Hub and CORS). They run against their own database, the real name plus _test, rebuilt on every run. Line coverage is 84.29%. The Postman collection has 97 requests and 114 tests, and all pass on a fresh database, including a game played to the end. The automatic check (npm run check) tests lines A to O and rebuilds the database from scratch.

## 6. Deployment

The API runs on Render from render.yaml: one free web service (quizspin-api-revan) and one free PostgreSQL database (quizspin-api-revan-db) in Singapore. The start command is `npm run start:render`, which runs the migrations, creates the first admin and starts the server. No seeders run on the server, because the demo password would open accounts. Secrets (HUB_API_KEY, CORS_ORIGINS, ADMIN_SCHOOL_ID, ADMIN_PASSWORD) are typed into Render and JWT_SECRET is generated there. The live address is https://quizspin-api-revan.onrender.com/api/v1, with docs at /api/v1/docs/. Free-plan limits: the service sleeps after