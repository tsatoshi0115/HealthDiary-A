const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const dotenv = require('dotenv');
const { VertexAI } = require('@google-cloud/vertexai');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// AI Initialization (Vertex AI)
const vertex_ai = new VertexAI({ project: process.env.GOOGLE_CLOUD_PROJECT || 'healthdialy-a', location: 'asia-northeast1' });
const model = vertex_ai.getGenerativeModel({
  model: 'gemini-1.5-flash',
});

let db = null;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    db = admin.firestore();
  } else {
    // Try default credentials (works on GCP Cloud Run)
    admin.initializeApp();
    db = admin.firestore();
    // Verify if we can actually use it (optional but safer)
  }
} catch (e) {
  console.log('Firebase Admin init failed (local fallback mode enabled):', e.message);
  db = null;
}

// Mock data for local development if DB is not available
const mockUsers = [{ id: 'HD-1001', name: 'Test User' }];
const mockLogs = [];

// API Endpoints
app.post('/api/login', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'ID is required' });

  if (db) {
    try {
      const userDoc = await db.collection('users').doc(userId).get();
      if (userDoc.exists) {
        return res.json({ success: true, user: userDoc.data() });
      }
    } catch (e) {
      console.error('Firestore Error:', e);
    }
  }

  // Fallback/Demo ID
  const mockUser = mockUsers.find(u => u.id === userId);
  if (mockUser) {
    return res.json({ success: true, user: mockUser });
  }

  res.status(401).json({ error: 'Invalid ID' });
});

app.post('/api/logs', async (req, res) => {
  const { userId, entry } = req.body;
  const logData = {
    userId,
    ...entry,
    timestamp: new Date().toISOString()
  };

  if (db) {
    try {
      await db.collection('logs').add(logData);
      return res.json({ success: true });
    } catch (e) {
      console.error('Firestore Save Error:', e);
    }
  }

  mockLogs.push(logData);
  res.json({ success: true });
});

app.get('/api/logs/:userId', async (req, res) => {
  const { userId } = req.params;

  if (db) {
    try {
      const snapshot = await db.collection('logs')
        .where('userId', '==', userId)
        .orderBy('timestamp', 'desc')
        .limit(20)
        .get();
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      return res.json(logs);
    } catch (e) {
      console.error('Firestore Fetch Error:', e);
    }
  }

  const logs = mockLogs.filter(l => l.userId === userId).sort((a,b) => b.timestamp - a.timestamp);
  res.json(logs);
});

// AI Deep Dive Endpoint
app.post('/api/ai/deep-dive', async (req, res) => {
  const { userId, questions, tags } = req.body;

  let historyContext = "";
  if (db && userId) {
    try {
      const snapshot = await db.collection('logs')
        .where('userId', '==', userId)
        .orderBy('timestamp', 'desc')
        .limit(3)
        .get();
      const previousLogs = snapshot.docs.map(doc => doc.data());
      if (previousLogs.length > 0) {
        historyContext = `\nRecent History:\n${previousLogs.map((l, i) => 
          `- Entry ${i+1}: Tags [${l.tags.join(', ')}], Questions [${JSON.stringify(l.questions)}]`
        ).join('\n')}`;
      }
    } catch (e) {
      console.error('History fetch error for AI:', e);
    }
  }

  if (!model) {
    // Mock response if AI is not configured
    return res.json({
      success: true,
      questions: [
        "前回（または以前）おっしゃっていた箇所に変化はありますか？",
        "安静にしていると症状は和らぎますか？",
        "水分は十分に摂れていますか？"
      ],
      tags: ["継続的な痛み", "水分補給", "要観察"]
    });
  }

  try {
    const prompt = `As a compassionate health assistant, the user feels unwell today.
Current context: ${JSON.stringify(questions)}
Current symptom tags: ${tags.join(', ')}
${historyContext}

Generate EXACTLY 3 specific Yes/No follow-up questions and exactly 5 potential detailed symptom tags in Japanese.
Consider their history if provided. For example, if they had knee pain last time, ask about the progress.
Return ONLY a JSON object with "questions" (array of strings) and "tags" (array of strings). Do not include any markdown formatting.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const candidate = response.candidates[0];
    const text = candidate.content.parts[0].text;
    const cleanText = text.replace(/```json|```/g, "").trim();
    res.json(JSON.parse(cleanText));
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ error: 'AI生成に失敗しました' });
  }
});

const PORT = process.env.PORT || 3001;

// Production: Serve static files from the React app
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('/*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
