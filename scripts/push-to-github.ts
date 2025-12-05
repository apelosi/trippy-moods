import { Octokit } from '@octokit/rest';
import { execSync } from 'child_process';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=github',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('GitHub not connected');
  }
  return accessToken;
}

async function getUncachableGitHubClient() {
  const accessToken = await getAccessToken();
  return new Octokit({ auth: accessToken });
}

async function main() {
  const repoName = 'trippy-moods';
  const description = 'Mood tracking application with psychedelic cosmic UI, AI-powered mood generation, and comprehensive analytics';
  
  console.log('Getting GitHub client...');
  const octokit = await getUncachableGitHubClient();
  
  console.log('Getting authenticated user...');
  const { data: user } = await octokit.users.getAuthenticated();
  console.log(`Authenticated as: ${user.login}`);
  
  console.log(`Creating repository: ${repoName}...`);
  try {
    const { data: repo } = await octokit.repos.createForAuthenticatedUser({
      name: repoName,
      description,
      private: false,
      auto_init: false,
    });
    console.log(`Repository created: ${repo.html_url}`);
  } catch (error: any) {
    if (error.status === 422) {
      console.log('Repository already exists, will push to existing repo');
    } else {
      throw error;
    }
  }
  
  const remoteUrl = `https://github.com/${user.login}/${repoName}.git`;
  
  console.log('Configuring git...');
  try {
    execSync('git remote remove github 2>/dev/null || true', { stdio: 'inherit' });
  } catch {}
  
  execSync(`git remote add github ${remoteUrl}`, { stdio: 'inherit' });
  
  console.log('Getting access token for push...');
  const token = await getAccessToken();
  
  const authenticatedUrl = `https://${token}@github.com/${user.login}/${repoName}.git`;
  
  console.log('Pushing code to GitHub...');
  execSync(`git push ${authenticatedUrl} HEAD:main --force`, { stdio: 'inherit' });
  
  console.log(`\nSuccess! Your code is now at: https://github.com/${user.login}/${repoName}`);
}

main().catch(console.error);
