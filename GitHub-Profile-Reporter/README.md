# GitHub Profile Reporter

## About the Project

A small Node.js console tool built for a coding school to check students' and developers' public GitHub activity without opening dozens of browser tabs. Given two GitHub usernames, it fetches each developer's public profile and up to 10 of their most recently updated public repositories, then prints a clean summary to the terminal.

It uses two public GitHub REST API endpoints:

- `GET https://api.github.com/users/USERNAME`
- `GET https://api.github.com/users/USERNAME/repos?per_page=10&sort=updated`

## Features

- Reports on two public GitHub users (defaults to `freecodecamp` and `nodejs`, or pass any two usernames via the command line).
- Lists up to 10 recently updated public repositories with language, star count, and direct GitHub URL (`html_url`).
- Summarizes unique programming languages, total stars, most-starred repository, and the top 3 repositories among the fetched list.
- Handles missing profile fields (`name`, `bio`), missing languages, and users with zero public repositories.
- Catches missing users (`404`), GitHub rate limits (`403` / `429` with `x-ratelimit-remaining: 0`), and offline/network failures cleanly without crashing.

## Technologies Used

- JavaScript
- Node.js 22 or later (built-in `fetch()`)
- GitHub REST API

## Concepts Demonstrated

- **Promises:** `fetch()` and `response.json()` both return Promises. A `fetch()` call starts *pending* while traveling over the network, becomes *fulfilled* when GitHub sends back an HTTP response (even a `404`), and becomes *rejected* if the network request itself fails (for example, no internet connection).
- **`async/await`:** `getReport()` and `runReports()` are `async` functions. Using `await` pauses only that function until a Promise settles, without blocking Node.js with a waiting loop. Other synchronous code can still run before a network response arrives.
- **`Promise.all()`:** Inside `getReport()`, `Promise.all([fetch(profileUrl, ...), fetch(reposUrl, ...)])` fires both requests at the same time. Even if the repository request finishes before the profile request, `Promise.all()` keeps the output array in the exact input order (`[profileResponse, reposResponse]`).
- **`try/catch/finally` & Error Handling:** `runReports()` wraps each `reporter.getReport()` call in `try/catch/finally`.
  - **404 (Missing User):** `fetch()` succeeds, `response.ok` is `false`, and `response.status === 404`, so `validateResponse()` throws `GitHubUserNotFoundError`.
  - **Rate Limit:** `response.status` is `403` or `429` and `x-ratelimit-remaining` is `"0"`, so we throw a clear message and do not retry.
  - **Network Failure:** `fetch()` rejects with a `TypeError` because the request never reached GitHub.
  - **`finally`:** Always prints `Report attempt finished.` whether the report succeeded or failed.
- **Custom Error Class:** `GitHubUserNotFoundError extends Error` lets the `catch` block check `error instanceof GitHubUserNotFoundError` and handle missing users separately.
- **Class vs. Plain Objects:** `GitHubReporter` is a class blueprint. `reporter1` and `reporter2` are two separate instances, each keeping its own `this.username` and methods (`getReport()`, `formatReport()`). By contrast, `profileData`, `reposData`, and the report object returned by `getReport()` are plain JavaScript objects that only hold data.

### Alternative `.then()`, `.catch()`, and `.finally()` Example

```javascript
const reporter = new GitHubReporter("freecodecamp");

reporter
  .getReport()
  .then((report) => {
    console.log(reporter.formatReport(report));
  })
  .catch((error) => {
    console.error(error.message);
  })
  .finally(() => {
    console.log("Report attempt finished.");
  });
```

### Sequential vs. Parallel Requests

If `getReport()` awaited each request one after another:

```javascript
const profileResponse = await fetch(profileUrl, requestOptions);
const reposResponse = await fetch(reposUrl, requestOptions);
```

the second request would not even start until the first one finished, so total waiting time would be roughly the sum of both network round-trips. Because the profile endpoint and repository endpoint only need `this.username` and do not depend on each other, running them in parallel with `Promise.all()` lets both requests travel over the network at the same time—so you generally wait only as long as the slower of the two requests rather than both back-to-back.

## Extra Challenges Implemented

- **Command-Line Arguments:** `runReports()` reads `process.argv[2]` and `process.argv[3]` so any two usernames can be passed via `node main.js <user1> <user2>`, falling back to `freecodecamp` and `nodejs` when omitted.
- **Programming Languages:** `getReport()` collects all unique programming languages across the returned repositories (excluding `"No language listed"`) and `formatReport()` displays them.
- **Top Three Repositories:** `getReport()` sorts a copy of the returned repositories by star count and selects the top three, clearly labeled in the output as the top three among the fetched repositories rather than all-time.
- **Repository Links:** Each formatted repository line includes `repo.html_url` so the repository can be opened directly in a browser.
- **Sequential vs. Parallel Comparison:** Documented above in the *Sequential vs. Parallel Requests* section.

## Questions

1. **Why can the profile and repository requests run in parallel?**
   Both URLs only depend on `this.username`, which we already have. Neither request needs data from the other, so `Promise.all()` can start both at once.

2. **Why do you `await response.json()` after awaiting `fetch()`?**
   `fetch()` resolves as soon as the response headers arrive, before the body is finished downloading and parsed as JSON. `response.json()` reads and parses the body asynchronously and returns its own Promise.

3. **How does an HTTP 404 differ from a rejected `fetch()` request?**
   An HTTP `404` means the request reached GitHub and GitHub answered "user not found," so `fetch()` fulfills with `response.ok === false`. A rejected `fetch()` means the request could not complete at all (such as being offline or a DNS failure).

4. **What does `this.username` refer to for each reporter instance?**
   It refers to the username stored on that specific `GitHubReporter` instance—`"freecodecamp"` on `reporter1` and `"nodejs"` on `reporter2` (or whichever usernames were passed in). Neither instance affects the other.

5. **Which callbacks appear in your program, and when do they run?**
   The arrow functions inside `.map()`, `.reduce()`, `.forEach()`, and `.sort()` in `getReport()` and `formatReport()` are synchronous callbacks: they run immediately, item by item, while those array methods execute. Unlike asynchronous callbacks (which wait in a queue for a network call or timer), they finish before moving to the next line.

## How to Run

1. Install **Node.js 22 or later** and connect to the internet.
2. Clone or download this repository.
3. Run with the default usernames (`freecodecamp` and `nodejs`):
   ```bash
   node main.js
   ```
4. Or pass any two GitHub usernames from the command line:
   ```bash
   node main.js github vercel
   ```
   You can also change the fallback defaults directly inside `runReports()` in `main.js`.

## Sample Output

### Successful Run (`node main.js`)

```text
============================================
GITHUB PROFILE REPORTER
============================================
Username: freeCodeCamp
Name: freeCodeCamp.org
Bio: Learn to code for free with millions of other people around the world 
Followers: 35300
Public repositories on GitHub: 244
Repositories shown: 10

RECENTLY UPDATED REPOSITORIES
--------------------------------------------
1. freeCodeCamp | TypeScript | 459981 stars | https://github.com/freeCodeCamp/freeCodeCamp
2. devdocs | Ruby | 39699 stars | https://github.com/freeCodeCamp/devdocs
3. boilerplate-mochachai | JavaScript | 231 stars | https://github.com/freeCodeCamp/boilerplate-mochachai
4. how-to-contribute-to-open-source | Ruby | 9355 stars | https://github.com/freeCodeCamp/how-to-contribute-to-open-source
5. mail-for-good | JavaScript | 3804 stars | https://github.com/freeCodeCamp/mail-for-good
6. demo-projects | JavaScript | 167 stars | https://github.com/freeCodeCamp/demo-projects
7. CurriculumExpansion | JavaScript | 340 stars | https://github.com/freeCodeCamp/CurriculumExpansion
8. coderadio-client | JavaScript | 147 stars | https://github.com/freeCodeCamp/coderadio-client
9. back-end-development-and-apis | JavaScript | 53 stars | https://github.com/freeCodeCamp/back-end-development-and-apis
10. mobile | Dart | 591 stars | https://github.com/freeCodeCamp/mobile
--------------------------------------------
Languages in shown repositories: TypeScript, Ruby, JavaScript, Dart
Total stars in shown repositories: 514368
Most starred shown repository: freeCodeCamp

TOP 3 AMONG FETCHED REPOSITORIES (not necessarily all-time)
--------------------------------------------
1. freeCodeCamp (459981 stars)
2. devdocs (39699 stars)
3. how-to-contribute-to-open-source (9355 stars)
Report attempt finished.
```

### Missing User Result (`node main.js freecodecamp made-up-user-123456`)

```text
GitHub user not found: made-up-user-123456
Report attempt finished.
```


