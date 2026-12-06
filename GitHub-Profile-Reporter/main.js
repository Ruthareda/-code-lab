class GitHubUserNotFoundError extends Error {
  constructor(username) {
    super(`GitHub user not found: ${username}`);
    this.name = "GitHubUserNotFoundError";
    this.username = username;
  }
}

class GitHubReporter {
  constructor(username) {
    this.username = username;
  }

  validateResponse(response) {
    if (response.status === 404) {
      throw new GitHubUserNotFoundError(this.username);
    }

    const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    if ((response.status === 403 || response.status === 429) && rateLimitRemaining === "0") {
      throw new Error("GitHub rate limit reached. Try again later.");
    }

    if (!response.ok) {
      throw new Error(`GitHub request failed with status ${response.status}.`);
    }
  }

  async getReport() {
    const profileUrl = `https://api.github.com/users/${this.username}`;
    const reposUrl = `https://api.github.com/users/${this.username}/repos?per_page=10&sort=updated`;
    const requestOptions = {
      headers: {
        "User-Agent": "github-profile-reporter"
      }
    };

    const [profileResponse, reposResponse] = await Promise.all([
      fetch(profileUrl, requestOptions),
      fetch(reposUrl, requestOptions)
    ]);

    this.validateResponse(profileResponse);
    this.validateResponse(reposResponse);

    const [profileData, reposData] = await Promise.all([
      profileResponse.json(),
      reposResponse.json()
    ]);

    const repositories = reposData.map((repo) => ({
      name: repo.name,
      language: repo.language || "No language listed",
      stars: repo.stargazers_count,
      url: repo.html_url
    }));

    const totalStars = repositories.reduce((sum, repo) => sum + repo.stars, 0);

    let mostStarredRepo = "None";
    let highestStars = -1;
    const languages = [];

    repositories.forEach((repo) => {
      if (repo.stars > highestStars) {
        highestStars = repo.stars;
        mostStarredRepo = repo.name;
      }

      if (repo.language !== "No language listed" && !languages.includes(repo.language)) {
        languages.push(repo.language);
      }
    });

    const topThreeRepositories = [...repositories]
      .sort((a, b) => b.stars - a.stars)
      .slice(0, 3);

    return {
      username: profileData.login,
      name: profileData.name || profileData.login,
      bio: profileData.bio || "No bio provided.",
      followers: profileData.followers,
      publicRepos: profileData.public_repos,
      repositoriesCount: repositories.length,
      repositories,
      topThreeRepositories,
      languages,
      totalStars,
      mostStarredRepo
    };
  }

  formatReport(report) {
    const repoLines =
      report.repositories.length === 0
        ? ["No public repositories found."]
        : report.repositories.map(
            (repo, index) =>
              `${index + 1}. ${repo.name} | ${repo.language} | ${repo.stars} stars | ${repo.url}`
          );

    const topThreeLines =
      report.topThreeRepositories.length === 0
        ? ["None"]
        : report.topThreeRepositories.map(
            (repo, index) => `${index + 1}. ${repo.name} (${repo.stars} stars)`
          );

    return [
      "============================================",
      "GITHUB PROFILE REPORTER",
      "============================================",
      `Username: ${report.username}`,
      `Name: ${report.name}`,
      `Bio: ${report.bio}`,
      `Followers: ${report.followers}`,
      `Public repositories on GitHub: ${report.publicRepos}`,
      `Repositories shown: ${report.repositoriesCount}`,
      "",
      "RECENTLY UPDATED REPOSITORIES",
      "--------------------------------------------",
      ...repoLines,
      "--------------------------------------------",
      `Languages in shown repositories: ${report.languages.length > 0 ? report.languages.join(", ") : "None"}`,
      `Total stars in shown repositories: ${report.totalStars}`,
      `Most starred shown repository: ${report.mostStarredRepo}`,
      "",
      "TOP 3 AMONG FETCHED REPOSITORIES (not necessarily all-time)",
      "--------------------------------------------",
      ...topThreeLines
    ].join("\n");
  }
}

async function runReports() {
  const username1 = process.argv[2] || "freecodecamp";
  const username2 = process.argv[3] || "nodejs";

  const reporter1 = new GitHubReporter(username1);
  const reporter2 = new GitHubReporter(username2);
  const reporters = [reporter1, reporter2];

  for (const reporter of reporters) {
    try {
      const report = await reporter.getReport();
      console.log(reporter.formatReport(report));
    } catch (error) {
      if (error instanceof GitHubUserNotFoundError) {
        console.error(error.message);
      } else if (error.message === "GitHub rate limit reached. Try again later.") {
        console.error(error.message);
      } else if (error instanceof TypeError) {
        console.error("Could not reach GitHub. Check your connection.");
      } else {
        console.error(error.message);
      }
    } finally {
      console.log("Report attempt finished.\n");
    }
  }
}

runReports();
