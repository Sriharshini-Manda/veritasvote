import * as algokit from '@algorandfoundation/algokit-utils';
import algosdk from 'algosdk';
import { VeritasVoteClient } from '../contracts/artifacts/VeritasVoteClient';
import * as fs from 'fs';
import * as path from 'path';

async function deploy() {
  console.log('🚀 Starting VeritasVote deployment to Testnet...');

  // 1. Connect to Algorand Testnet
  const algod = algokit.getAlgoClient(algokit.getAlgoNodeConfig('testnet', 'algod'));
  const indexer = algokit.getAlgoIndexerClient(algokit.getAlgoNodeConfig('testnet', 'indexer'));

  // 2. Load admin wallet from mnemonic
  const mnemonic = process.env.ADMIN_MNEMONIC;
  if (!mnemonic) {
    throw new Error('❌ ADMIN_MNEMONIC environment variable is not set');
  }

  const adminAccount = algosdk.mnemonicToSecretKey(mnemonic);
  const senderInfo = await algod.accountInformation(adminAccount.addr).do();
  console.log(`✅ Loaded Admin Account: ${adminAccount.addr}`);
  console.log(`💰 Balance: ${algokit.microAlgos(senderInfo.amount).algos} ALGO`);

  // 3. Deploy the contract
  console.log('⏳ Deploying contract...');
  
  const contractJson = fs.readFileSync(path.join(__dirname, '../contracts/artifacts/VeritasVote.arc32.json'), 'utf8');
  const appSpec = JSON.parse(contractJson);

  const appClient = algokit.getAppClient(
    {
      resolveBy: 'id',
      id: 0,
      sender: adminAccount,
      app: appSpec,
    },
    algod
  );

  const createResult = await appClient.create({
    method: 'createApplication',
    methodArgs: [],
  });
  const appId = createResult.appId;
  const appAddress = createResult.appAddress;
  console.log(`✅ Contract deployed! App ID: ${appId}`);

  // 4. Fund the app account for Box storage
  console.log(`⏳ Funding App Address (${appAddress}) with 3 ALGO for Box storage...`);
  await algokit.transferAlgos(
    {
      amount: algokit.algos(3),
      from: adminAccount,
      to: appAddress,
    },
    algod
  );
  console.log(`✅ App funded successfully.`);

  // 5. Call bootstrap() with window timestamps
  const enrollStartEnv = process.env.ENROLL_START;
  const enrollEndEnv = process.env.ENROLL_END;

  if (!enrollStartEnv || !enrollEndEnv) {
    throw new Error('❌ ENROLL_START and ENROLL_END environment variables must be set (Unix timestamps)');
  }

  const enrollStart = BigInt(enrollStartEnv);
  const enrollEnd = BigInt(enrollEndEnv);

  console.log(`⏳ Bootstrapping contract... (Start: ${enrollStart}, End: ${enrollEnd})`);
  await appClient.call({
    method: 'bootstrap',
    methodArgs: [enrollStart, enrollEnd],
  });
  console.log(`✅ Bootstrap complete!`);

  // 6. Save the App ID to deployed-app-id.txt
  const outputPath = path.join(__dirname, 'deployed-app-id.txt');
  fs.writeFileSync(outputPath, appId.toString());
  console.log(`📝 App ID saved to ${outputPath}`);

  console.log(`🎉 Deployment workflow finished successfully.`);
}

deploy().catch((e) => {
  console.error('❌ Deployment failed:', e);
  process.exit(1);
});
