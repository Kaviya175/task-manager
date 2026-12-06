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

The Amplify Gen 2 sandbox provisions the backend and writes `amplify_outputs.json`. Restart Vite after provisioning; the frontend then switches to Cognito sign-in and live cloud data. The generated file contains public client configuration (not credentials) and must be committed with the app so a static hosting build can connect to this backend.

## Deploy using Amplify Hosting

1. Push the repository to GitLab or another supported Git provider.
2. In AWS Amplify, connect the repository and choose the `taskmanager-react` app root.
3. Use `npm ci` as the install command, `npm run build` as the build command, and `dist` as the output directory. Do not run `ampx pipeline-deploy` in the Gen 3 hosting build; this project already has a Gen 2 backend and that command requires Gen 2 app and branch identifiers.
4. Commit the generated `amplify_outputs.json` alongside the frontend. It contains the public endpoint and client IDs the frontend needs to use the existing Cognito and AppSync backend.
5. Open the hosted URL and create an account.

If the backend changes, regenerate and commit `amplify_outputs.json` again. Review AWS service pricing for your selected region before provisioning.
