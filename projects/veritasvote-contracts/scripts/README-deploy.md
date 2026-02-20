# Deploying VeritasVote to Testnet

This guide outlines the steps required to deploy the `VeritasVote` smart contract to the Algorand Testnet using the automated `deploy.ts` script.

## 1. Environment Variables

Before running the deployment script, you must configure your environment variables.

Create a `.env` file in the root of `veritasvote-contracts` (or set these directly in your terminal) containing:

```env
# The 25-word mnemonic passphrase for the account deploying the contract.
# WARNING: Ensure this Testnet account is funded with at least ~4 ALGOs.
ADMIN_MNEMONIC="word1 word2 word3 ... word25"

# The Unix Timestamp (in seconds) defining when the enrollment window OPENS
ENROLL_START=1700000000

# The Unix Timestamp (in seconds) defining when the enrollment window CLOSES
ENROLL_END=1700086400
```

> **Note:** The deployer account will be charged standard network transaction fees and will also be required to fund the newly created Application Address with ~3 ALGOs to sponsor Box Storage allocations.

## 2. Install Dependencies

Ensure that you have installed the necessary node modules for the TEALScript client to function.

```bash
npm install
```

## 3. Run the Deployment Script

Execute the script using `ts-node`. Running this script will automatically deploy the App, fund its account for storage, and call the `bootstrap()` method with your configured timestamps.

```bash
npx ts-node scripts/deploy.ts
```

_(Note: Depending on your environment, you may need to load the env file first using a tool like `dotenv-cli`, e.g., `npx dotenv -e .env -- ts-node scripts/deploy.ts`)_

## 4. Retrieve the App ID

If the deployment is successful, the terminal will print:

```
✅ Contract deployed! App ID: 123456789
```

The script will automatically write this numerical **App ID** directly to `scripts/deployed-app-id.txt`. Open this file to copy the ID and configure it as `VITE_APP_ID` in your frontend project's `.env` configuration.
