# Development journey: QuizSpin API

Student: Revan Gealone · Section: 3-1 · Group: Group 7

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 2 to Dec 4, 2026 · Time spent: 8 hours
- Goal: Give the API real accounts, so every request comes from a logged-in user with a token instead of the X-Demo-User header.
- What I built: a migration that changes roles to PLAYER, HOST and ADMIN; POST /auth/register, POST /auth/login and GET /auth/me; auth validators; a demo-passwords seeder and a demo admin seeder; admin routes (GET /users and PATCH /users/:id/role); POST /sessions/:code/answers so a game can be played to the end; and a Postman collection with 61 requests that logs in and sends a bearer token.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/4 · 338c33f · cd036de · 2f4daa0 · 99558f5 · 5ffde37 · 26cbe88 · 9321005
- Problem I hit: Three things went wrong. First, token.js read env.jwt.secret but my env.js exported jwtSecret, so login would have crashed. Second, my demo-passwords seeder only updated accounts with a NULL password, but the old seeder had saved the text "not-a-real-hash", so nobody could log in. Third, after I added the validator, /auth/me answered 500 and weak passwords were accepted, because the old auth controller and routes were still in place.
- How I solved it: For the first, I changed env.js to export a jwt object with secret and expiresIn so it matches token.js. For the second, I changed the seeder to also replace the placeholder hash, and I fixed its undo, because the password_hash column cannot be NULL. For the third, I replaced the controller and routes with the new versions and ran npm run check again until lines H, I and J were green.
- Decision I made and why: A wrong password and an unknown school ID return the same 401 (INVALID_CREDENTIALS). If the messages were different, someone could use the login to find which school IDs have accounts. Register also always creates a PLAYER, even if the body asks for ADMIN, so nobody can make themselves an admin.
- Changes to my design set: The users table now has a password_hash column, and roles are PLAYER, HOST and ADMIN in capitals. I also added the endpoints /auth/register, /auth/login, /auth/me, /users, /users/:id/role and /sessions/:code/answers to my endpoint table.
- What I would explain to a classmate: bcrypt turns a password into a hash that cannot be reversed, and it adds a random salt, so two people with the same password get different hashes. We store only the hash. A login token is signed with JWT_SECRET, so anyone can read it but nobody can change it without the signature failing.
- AI tools: I used an AI assistant to help write and fix the auth code, the seeders, the answers feature and the Postman collection, and to read error messages. I ran every command myself and I read each file so I can explain it.

## M2 · The question bank
- Dates worked: Dec 4, 2026 · Time spent: 6 hours
- Goal: Make the question bank usable: lists with paging, search and sorting, questions inside a set, and a cover picture for each set.
- What I built: paging with ?page and ?limit on GET /question-sets, a ?q= title search, an allow-listed ?sort= and ?order=, ?include=questions on "read one", the routes GET, POST, PATCH and DELETE under /question-sets/:id/questions, a Question model, and PUT /question-sets/:id/cover with a new cover column. I also added 24 requests to Postman, so the collection now has 85.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/5 · 03ca0e9 · 2a234c0 · f6498a4
- Problem I hit: The module talks about a separate table of choices and a transaction to save a question with its choices. My questions table keeps the four choices as columns (choice_a to choice_d) with one correct_choice letter, so I had to work out what "exactly one correct choice" means for my design.
- How I solved it: I decided the rule is that correct_choice must be exactly one of A, B, C or D, and that the choice it points to must have text. The validator checks this when a question is created, and the service checks it again when a question is edited, because an edit can empty a choice. A question is one row, so saving it is already all or nothing and I did not need a transaction.
- Decision I made and why: A set that a game already used is frozen, so adding, editing or deleting its questions answers 409. The cost is that a host must copy a set to change it, but finished games stay true. Renaming the set still works. I also check ?sort= against a fixed list, because a column name cannot be a bound SQL parameter, while ?q= is bound safely.
- Changes to my design set: question_sets has a new nullable cover column. The endpoint table gained the questions routes under a set and PUT /question-sets/:id/cover. The list endpoint now answers { data, meta }.
- What I would explain to a classmate: include=questions loads a set and all its questions in one query. Without it, the code would run one extra query for every row, which is the N+1 problem. For uploads, the server accepts only a PNG or JPEG of at most 1 MB and picks the file name itself, so a client cannot choose a path or overwrite another file.
- AI tools: I used an AI assistant to help write the question code, the cover upload and the Postman requests, and to read results. I ran every command myself and I read each file so I can explain it.

## M3 · Gameplay
- Dates worked: Dec 5, 2026 · Time spent: 5 hours
- Goal: Make the game playable from start to finish, with the server deciding the current question, the time and the score.
- What I built: a migration adding current_position and question_started_at to game_sessions; the active status now starts at question 1 and starts the clock; PATCH /sessions/:code also accepts current_position (409 NOT_NEXT_QUESTION and NO_MORE_QUESTIONS); GET /sessions/:code/question, which never sends the correct choice; a reworked POST /sessions/:code/answers; a pointsFor function in src/utils/scoring.js; GET /sessions/:code/leaderboard; and a Postman folder that plays a whole game. The collection now has 97 requests.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/6 · 40e7de6 · faa7cd3
- Problem I hit: The early answers route I made in M1 let a player answer any question with flat points, and the server did not know which question the game was on. It could not measure time or follow the module's rules.
- How I solved it: I added current_position and question_started_at to the session, so the server always knows the current question and when it started. Then I rewrote the answer service to check, in order: the game is active, the player joined, it is the current question, the choice exists, and the question was not answered yet. I also replaced the old Postman folder, because it answered questions 1, 2 and 3 without moving on, which the server now refuses.
- Decision I made and why: The server measures the time and scores the answer, because anything a client sends can be edited. The score is round(points x (1 - elapsed / (2 x 20 s))) with a 20 second limit. A late answer is saved with 0 points, so a slow player can still complete the game. The cost is that a player can run out the clock on purpose and earn nothing. Questions are ordered by question_id, because my questions table has no position column.
- Changes to my design set: game_sessions has two new columns. PATCH /sessions/:code now accepts current_position. POST /sessions/:code/answers changed from my first version: the server now checks the current question, times it and scores it. GET /sessions/:code/question and GET /sessions/:code/leaderboard are new endpoints. Nothing was dropped.
- What I would explain to a classmate: The server decides time and score, never the client, because a client can send any number it likes. Ties share a rank, so scores of 30, 20, 20 and 10 get ranks 1, 2, 2 and 4.
- AI tools: I used an AI assistant to help write the gameplay code, the scoring function and the Postman folder, and to read results. I ran every command myself and I read each file so I can explain it.

## M4 · Automated tests and server preparation
- Dates worked: Dec 6 to Dec 7, 2026 · Time spent: 4 hours
- Goal: Get the API ready to run on a server, and prove with automatic tests that it works.
- What I built: helmet, cors and trust proxy in app.js; DATABASE_URL and DB_SSL support in env.js, database.js and models/index.js; a start:render script; render.yaml with my own names and no secret values; a rehearsal of a production start on an empty database; and 49 Jest tests (unit tests with jest.mock and HTTP tests with supertest) with 82.73% line coverage.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/7 · https://github.com/revangealone-eng/quizspin-api/pull/8 · fcf682e · 0bb4c85 · cd708b7
- Problem I hit: Two things. First, after my production rehearsal worked, I saw that render.yaml still had a leftover block with the CHANGE-ME names, so Render would have deployed a wrong name. Second, psql was not recognized on my computer, so I could not create the throwaway rehearsal database the usual way.
- How I solved it: For the first, I replaced the whole file with the correct version and searched it for the word CHANGE to make sure nothing was left, then pushed the fix. For the second, I used a short Node script with the pg package, reading my database settings from .env, to create and later drop the database quizspin_rehearsal.
- Decision I made and why: The server uses one DATABASE_URL instead of five DB_ keys, because that is what Render gives. sequelize-cli moved to dependencies because Render installs without devDependencies. No seeders run on the server, because the demo password would open real accounts. The tests use their own database, my database name plus _test, so running them never deletes my own data. The cost is that the first test run is slower, because it rebuilds that database.
- Changes to my design set: No table changed. env.js has new optional settings (DATABASE_URL, DB_SSL), and the README has a new section on how to run the tests.
- What I would explain to a classmate: A unit test checks one function alone, with fake repositories, so it is fast and precise. An HTTP test sends a real request through every layer to a test database. CORS only tells browsers which pages may read the answers. curl and Postman ignore it, so it does not protect /results. The Hub key does.
- AI tools: I used an AI assistant to help write the server settings, the tests and the rehearsal steps, and to read results. I ran every command myself and I read each file so I can explain it.

## M5 · API documentation and deployment
- Dates worked: Dec 7 to Dec 8, 2026 · Time spent: 5 hours
- Goal: Document every endpoint so anyone can try the API, and put the API live on the internet.
- What I built: a full OpenAPI 3 document in src/docs/openapi.yaml with 26 operations, reusable schemas and error responses, and the bearerAuth and hubKey security schemes; the docs routes mounted before the login check so /openapi.json and /docs are public; the docs test switched on; a deployment on Render from render.yaml (a free web service and a free PostgreSQL database); and the Live API line in the README.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/10 · https://github.com/revangealone-eng/quizspin-api/pull/11 · 9035395 · 5a7d7ca
- Problem I hit: The first deploy on Render failed. The build passed, but the server exited with status 1 right after starting. The red line "9 vulnerabilities" in the log looked like the error, but it was only an npm warning.
- How I solved it: I scrolled to the end of the log and found the real message: create-admin failed because ADMIN_PASSWORD must be at least 12 characters long. My password had only 10. I changed it in the service's Environment tab, saved, and Render redeployed. The log then showed the migrations, the admin being created, and the server listening, and /health answered with the database up.
- Decision I made and why: The docs are written by hand and read once when the API starts, so the version number comes from package.json. The docs routes are public, so anyone can read them, but protected endpoints still need Authorize with a token. No secret is written in render.yaml. The Hub key, the admin ID and the admin password are typed into Render. The cost is that I must keep them in my own notes.
- Changes to my design set: No table changed. The endpoint table now matches the OpenAPI document. The free Render database was created on Dec 8, 2026 and expires 30 days later.
- What I would explain to a classmate: OpenAPI describes every path and verb with its parameters, request body and every response it can give, and Swagger UI turns that into a page where I can click Authorize and try an endpoint. On Render, the free service sleeps after 15 minutes without requests and takes about a minute to wake, so I open /health before showing the API.
- AI tools: I used an AI assistant to help write the OpenAPI document and to read the deploy log and the check results. I tried the docs myself in Swagger UI, ran every command myself, and I read each file so I can explain it.

## M6 · The SE1 portfolio and the release
- Dates worked: Dec 8 to Dec 9, 2026 · Time spent: 6 hours
- Goal: Document the system as built, and release version 1.0.0.
- What I built: docs/technical-spec.md, docs/user-guide.md, docs/se2-handoff.md, the generated data dictionary and API reference, six diagrams in docs/diagrams/ (use case, class, sequence, activity, ERD, architecture), CHANGELOG.md, and an updated README with the check badge, the endpoint table and a "Deploying to Render" section. I tagged v1.0.0 and published a GitHub release.
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/13 · cb625e8 · f11cadf · 89c8633
- Problem I hit: My six diagram files were saved as erd.png.png, activity.png.png and so on, because the extension was added twice, so the check could not find the exact names. My README also still described a wheel, Hub Contract v1.2 and X-Demo-User, which no longer matched my API.
- How I solved it: I listed the folder with Get-ChildItem, saw the doubled extension, and renamed the files with Rename-Item. Then I ran npm run check and line O turned green. I re-read my README against my technical spec and fixed the wheel line, the contract version and the login instructions.
- Decision I made and why: I wrote the late-answer rule and the frozen question sets into my documented decisions. The cost is that a host must copy a set to fix a typo, but finished games stay true to the questions that were played.
- Changes to my design set: The Week 6 diagrams showed a wheel and no login, so I redrew all six to match the code.
- What I would explain to a classmate: Documentation must describe the system as built. If the README and the code disagree, the reader cannot trust either one.
- AI tools: I used an AI assistant to help draft the documents and the Mermaid diagram text. I ran every command myself and I read each file so I can explain it.

## M7 · The Test Report
- Dates worked: Dec 9 to Dec 15, 2026 · Time spent: 10 hours
- Goal: Prove with eight testing tools that my API works, and fix what the tests find.
- What I built: docs/test-report.pdf (eleven sections), a release v1.0.1 that fixes the /game-info description, and a live game played on Render (game 976161, scores 90 and 80, ranks 1 and 2).
- Evidence: https://github.com/revangealone-eng/quizspin-api/pull/NUMBER · 8fcfd41 · 1df598f · 00e3695
- Problem I hit: Testing from outside found that the live /game-info still said players spin a wheel, which my API does not have. My first test runs also failed because of how I ran them: the Postman Accounts folder alone had no tokens (401), newman with --working-dir could not find the upload files (400), and newman against a stopped server gave ECONNREFUSED.
- How I solved it: I changed the description, bumped the version to 1.0.1, tagged and released it. For the test runs I ran the whole collection, ran newman from the project root, and checked /health before every run.
- Decision I made and why: I released v1.0.1 instead of only noting the fix, because the guide says a later fix gets a new PATCH version. The cost is that I had to re-run my checks and repeat some screenshots on the new build.
- Changes to my design set: none. The Swagger documentation already matched the API.
- What I would explain to a classmate: A test proves something only for what it ran. My coverage is 84.29 % of lines but only 60.86 % of branches, so many error paths never ran in Jest, and I still need the Postman collection and tests from outside to catch what the unit tests miss.
- AI tools: I used an AI assistant to help draft the test report and to read test output. I ran every command and every request myself, took every screenshot from my own screen, and I read the whole report so I can explain it.