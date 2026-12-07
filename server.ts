import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const GAME_STORE_FILE = path.resolve(DATA_DIR, 'mzansi-game-store.json');

interface LeaderboardEntry {
  id: string;
  driverName: string;
  score: number;
  tripsCompleted: number;
  bestRating: number;
  vehicleLabel: string;
  difficulty: string;
  seasonId: string;
  updatedAt: string;
}

interface ServerGameStore {
  leaderboard: LeaderboardEntry[];
  lastSaveSnapshot?: Record<string, unknown>;
  updatedAt: string;
}

const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed_1',
    driverName: 'Kabelo_MamsGTi',
    score: 18450,
    tripsCompleted: 14,
    bestRating: 4.95,
    vehicleLabel: 'Golf Stance',
    difficulty: 'nightshift',
    seasonId: 'dezemba_stance',
    updatedAt: '2026-12-01T18:20:00Z',
  },
  {
    id: 'seed_2',
    driverName: 'Thabo_Box325',
    score: 15200,
    tripsCompleted: 11,
    bestRating: 4.9,
    vehicleLabel: 'Box Sedan',
    difficulty: 'rush',
    seasonId: 'highveld_summer',
    updatedAt: '2026-12-01T15:10:00Z',
  },
  {
    id: 'seed_3',
    driverName: 'Lerato_MenlynRun',
    score: 12900,
    tripsCompleted: 10,
    bestRating: 4.88,
    vehicleLabel: 'Pocket Hatch',
    difficulty: 'rush',
    seasonId: 'jacaranda_bloom',
    updatedAt: '2026-11-30T20:40:00Z',
  },
  {
    id: 'seed_4',
    driverName: 'Sbu_TsamayaKing',
    score: 9850,
    tripsCompleted: 8,
    bestRating: 4.75,
    vehicleLabel: 'Golf Stance',
    difficulty: 'chill',
    seasonId: 'highveld_summer',
    updatedAt: '2026-11-29T12:00:00Z',
  },
];

function readGameStore(): ServerGameStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(GAME_STORE_FILE)) {
      const initial: ServerGameStore = {
        leaderboard: INITIAL_LEADERBOARD,
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(GAME_STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(GAME_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ServerGameStore>;
    return {
      leaderboard: Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
        ? parsed.leaderboard
        : INITIAL_LEADERBOARD,
      lastSaveSnapshot: parsed.lastSaveSnapshot,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return {
      leaderboard: INITIAL_LEADERBOARD,
      updatedAt: new Date().toISOString(),
    };
  }
}

function writeGameStore(store: ServerGameStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(GAME_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist game store:', err);
  }
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/403|PERMISSION_DENIED|API_KEY_INVALID|400/i.test(raw) && /key|permission/i.test(raw)) {
    return {
      status: 403,
      message: 'Please check or select your Gemini API key in Settings > Secrets.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Video generation requires a billing-enabled API key in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unexpected server error while calling Gemini API.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Game-file persistence & shared leaderboard routes
  app.get('/api/game-data', (_req, res) => {
    const store = readGameStore();
    res.json({
      leaderboard: store.leaderboard,
      updatedAt: store.updatedAt,
    });
  });

  app.post('/api/game-data', (req, res) => {
    const store = readGameStore();
    const body = req.body as { save?: Record<string, unknown> };
    if (body?.save && typeof body.save === 'object') {
      store.lastSaveSnapshot = body.save;
      store.updatedAt = new Date().toISOString();
      writeGameStore(store);
    }
    res.json({
      ok: true,
      leaderboard: store.leaderboard,
      updatedAt: store.updatedAt,
    });
  });

  app.post('/api/leaderboard', (req, res) => {
    const store = readGameStore();
    const {
      driverName,
      score,
      tripsCompleted,
      bestRating,
      vehicleLabel,
      difficulty,
      seasonId,
    } = req.body as Partial<LeaderboardEntry>;

    if (!driverName || typeof score !== 'number') {
      res.status(400).json({ error: 'driverName and numeric score are required.' });
      return;
    }

    const cleanName = String(driverName).trim().slice(0, 28) || 'Mzansi_Driver';
    const existingIdx = store.leaderboard.findIndex(
      (e) => e.driverName.toLowerCase() === cleanName.toLowerCase() && e.difficulty === difficulty,
    );

    const newEntry: LeaderboardEntry = {
      id: `drv_${Date.now()}`,
      driverName: cleanName,
      score: Math.max(0, Math.round(score)),
      tripsCompleted: Math.max(0, Number(tripsCompleted || 0)),
      bestRating: Math.min(5, Math.max(1, Number(bestRating || 5))),
      vehicleLabel: String(vehicleLabel || 'Golf Stance').slice(0, 32),
      difficulty: String(difficulty || 'rush'),
      seasonId: String(seasonId || 'highveld_summer'),
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      if (newEntry.score >= store.leaderboard[existingIdx].score) {
        store.leaderboard[existingIdx] = newEntry;
      }
    } else {
      store.leaderboard.push(newEntry);
    }

    store.leaderboard.sort((a, b) => b.score - a.score);
    store.leaderboard = store.leaderboard.slice(0, 25);
    store.updatedAt = new Date().toISOString();
    writeGameStore(store);

    res.json({ leaderboard: store.leaderboard });
  });

  // Google Search Grounding endpoint using gemini-4-hydrogen
  app.post('/api/local-intel', async (req, res) => {
    try {
      const { query, landmark } = req.body as { query?: string; landmark?: string };
      const cleanQuery = (query || '').trim();
      const targetTopic =
        cleanQuery ||
        (landmark
          ? `Latest real-world local facts, transport routes, and community vibe around ${landmark} in Mamelodi and Pretoria East, South Africa`
          : 'Mamelodi and Pretoria East landmarks, Tsamaya Avenue, Solomon Mahlangu Drive, and South African Amapiano stance car culture');

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Provide concise, grounded, up-to-date South African local context for a driver cruising Mamelodi and Pretoria East. Focus on: ${targetTopic}. Keep it practical, culturally authentic (mentioning real routes, landmarks, or music/car culture where relevant), and under 160 words.`,
        config: {
          systemInstruction:
            'You are a knowledgeable Pretoria East and Mamelodi local guide for Mzansi Low Ride 3D. Always rely on grounded web search facts.',
          tools: [{ googleSearch: {} }],
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: Array<{ title: string; uri: string }> = [];
      const seen = new Set<string>();
      for (const chunk of chunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri && !seen.has(web.uri)) {
          seen.add(web.uri);
          sources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }

      res.json({
        query: targetTopic,
        text: response.text || 'No grounded summary returned.',
        sources,
        groundedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Image-to-Video Animation endpoint via Interactions API (gemini-omni-1.2-flash)
  app.post('/api/video/animate', async (req, res) => {
    try {
      const { imageBase64, mimeType, prompt, aspectRatio } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        prompt?: string;
        aspectRatio?: '16:9' | '9:16';
      };

      if (!imageBase64) {
        res.status(400).json({ error: 'Please upload or capture an image first.' });
        return;
      }

      const cleanRatio: '16:9' | '9:16' = aspectRatio === '9:16' ? '9:16' : '16:9';
      const cleanMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/png';
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      const motionPrompt =
        (prompt || '').trim() ||
        'Smooth cinematic low-angle camera orbit around this customized Mzansi stance car parked in sunlit Mamelodi and Pretoria East, gentle heat shimmer, subtle suspension bounce, vibrant urban atmosphere.';

      const ai = getGenAIClient();
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: cleanMime,
              data: cleanBase64,
            },
            {
              type: 'text',
              text: motionPrompt,
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: cleanRatio,
            duration: '6s',
            resolution: '720p',
          },
        },
        { timeout: 300000 },
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        res.status(502).json({
          error: 'Video generation completed without a video payload. Please try another prompt.',
        });
        return;
      }

      res.json({
        videoBase64: videoPart.data || null,
        videoUri: videoPart.uri || null,
        mimeType: videoPart.mime_type || 'video/mp4',
        aspectRatio: cleanRatio,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mzansi Low Ride 3D server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
