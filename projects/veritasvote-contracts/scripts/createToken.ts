import * as algokit from '@algorandfoundation/algokit-utils';
import algosdk from 'algosdk';
import * as fs from 'fs';
import * as path from 'path';

async function createToken() {
  console.log('🚀 Starting VVOTE Token Creation on Testnet...');

  // 1. Connect to Algorand Testnet
  const algod = algokit.getAlgoClient(algokit.getAlgoNodeConfig('testnet', 'algod'));

  // 2. Load admin wallet from environment
  const mnemonic = process.env.ADMIN_MNEMONIC;
  if (!mnemonic) {
    throw new Error('❌ ADMIN_MNEMONIC environment variable is not set');
  }

  const adminAccount = algosdk.mnemonicToSecretKey(mnemonic);
  const senderInfo = await algod.accountInformation(adminAccount.addr).do();
  console.log(`✅ Loaded Admin Account: ${adminAccount.addr}`);
  console.log(`💰 Balance: ${algokit.microAlgos(senderInfo.amount).algos} ALGO`);

  // 3. Create the ASA
  console.log('⏳ Creating VVOTE Asset...');
  
  const suggestedParams = await algod.getTransactionParams().do();

  const assetCreateTxn = algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
    sender: adminAccount.addr.toString(),
    suggestedParams,
    defaultFrozen: false,
    unitName: 'VVOTE',
    assetName: 'VeritasVote',
    manager: adminAccount.addr.toString(),
    reserve: adminAccount.addr.toString(),
    freeze: adminAccount.addr.toString(),
    clawback: adminAccount.addr.toString(),
    total: 10000,
    decimals: 0,
  } as any);

  const signedTxn = assetCreateTxn.signTxn(adminAccount.sk);
  const sentTxn = await algod.sendRawTransaction(signedTxn).do();
  const txId = sentTxn.txid; // Typescript might misinterpret the casing
  console.log(`⏳ Transaction sent with ID: ${txId}. Waiting for confirmation...`);

  const confirmedTxn = await algosdk.waitForConfirmation(algod, txId as string, 4);
  const assetIndex = confirmedTxn.assetIndex;

  if (!assetIndex) {
    throw new Error('❌ Asset creation failed or asset ID not returned.');
  }

  console.log(`✅ Asset created! ASA ID: ${assetIndex}`);

  // 4. Save the ASA ID to deployed-asa-id.txt
  const outputPath = path.join(__dirname, 'deployed-asa-id.txt');
  fs.writeFileSync(outputPath, assetIndex.toString());
  console.log(`📝 ASA ID saved to ${outputPath}`);

  // 5. Print Instructions
  console.log('\n==================================================');
  console.log('🚀 ALMOST THERE! 🚀');
  console.log(`Now set VITE_ASA_ID=${assetIndex} in your .env file`);
  console.log('==================================================\n');
}

createToken().catch((e) => {
  console.error('❌ Token creation failed:', e);
  process.exit(1);
});
