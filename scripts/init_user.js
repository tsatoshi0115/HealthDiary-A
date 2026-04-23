const admin = require('firebase-admin');

// 1. Firebase Service Account JSON を環境変数に設定するか、
//    以下に直接パスを指定して初期化してください。
// admin.initializeApp({
//   credential: admin.credential.cert(require('./path-to-your-service-account.json'))
// });

async function createUser(id, name) {
  const db = admin.firestore();
  await db.collection('users').doc(id).set({
    name: name,
    createdAt: new Date().toISOString()
  });
  console.log(`User ${id} created successfully.`);
}

const userId = process.argv[2] || 'HD-1001';
const userName = process.argv[3] || 'テスト利用者';

if (!admin.apps.length) {
  console.log('Error: Firebase Admin is not initialized. Please configure it in the script.');
  process.exit(1);
}

createUser(userId, userName);
