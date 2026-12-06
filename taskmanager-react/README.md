# Daymark — AWS Amplify task manager

Daymark is a responsive personal task manager built with React and Vite. When connected to its Amplify backend, it uses Amazon Cognito for email sign-in, AWS AppSync for its API, and Amazon DynamoDB for owner-protected task storage. Every account sees only its own tasks.

## Preview the app

```bash
npm install
npm run dev
```

Without an Amplify backend, the app runs in preview mode and saves tasks in the current browser. This is useful for exploring the interface but is not cloud storage.

## Provision a development backend

Requires Node.js 20.19+ or 22.12+ and an AWS account with credentials configured. Provisioning AWS resources may incur charges.

```bash
npm run sandbox
```

The Amplify Gen 2 sandbox provisions the development backend and writes `amplify_outputs.json`. Restart Vite after provisioning; the frontend then switches to Cognito sign-in and live cloud data. Keep the sandbox process running while developing.

## Deploy using Amplify Hosting

1. Push the repository to GitHub or another supported Git provider.
2. In AWS Amplify, choose **Deploy an app** and connect the repository.
3. Set the app root to `taskmanager-react` for this monorepo. The included `amplify.yml` configures the build from this root.
4. Deploy a branch. Amplify builds and hosts the frontend and provisions its backend.
5. Open the hosted URL and create an account.

The generated `amplify_outputs.json` is intentionally not committed; Amplify generates the production outputs for each deployed environment. Review AWS service pricing for your selected region before provisioning.
