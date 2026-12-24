import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load public Firebase config strictly for server-side ID token verification
let firebaseApiKey = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
    firebaseApiKey = parsed.apiKey || '';
  }
} catch {
  firebaseApiKey = '';
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_CATEGORIES = [
  'water_leakage',
  'broken_pipeline',
  'no_water',
  'drainage',
  'road_damage',
  'street_light',
  'garbage',
  'electricity',
];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'emergency'];

async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<{ uid: string; email?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096 || !firebaseApiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: { localId?: string; email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Simple health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Server-side Gemini image criticality analysis for civic problem reports
  app.post('/api/analyze-problem', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseIdToken(req.headers.authorization);
    if (!caller) {
      res.status(401).json({ error: 'Please sign in to analyze problem photos.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      city?: unknown;
      userNote?: unknown;
    };

    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawData = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 60) : 'Pakistan';
    const userNote = typeof body.userNote === 'string' ? body.userNote.trim().slice(0, 300) : '';

    if (!ALLOWED_MIME_TYPES.has(rawMime)) {
      res.status(400).json({ error: 'Please upload a JPEG, PNG, or WebP image.' });
      return;
    }

    const cleanedBase64 = rawData.includes(',') ? rawData.split(',').pop() || '' : rawData;
    if (!cleanedBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(cleanedBase64)) {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }

    const approxBytes = Math.floor((cleanedBase64.length * 3) / 4);
    if (approxBytes > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Image must be 5 MB or smaller.' });
      return;
    }

    const promptText = [
      `Inspect this photo submitted by a resident in ${city}, Pakistan for Jalora civic reporting.`,
      userNote ? `Resident note: ${userNote}` : '',
      'Assess the real visible civic or water/infrastructure problem and its criticality/severity.',
      'Be honest, concise, and practical. If the photo is unclear or unrelated to a civic/water issue, set isRelevantIssue to false and explain briefly in critique.',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a municipal civic infrastructure and water-utility inspector for Jalora in Pakistan. Analyze uploaded problem photos accurately, score criticality from 1 (minor) to 10 (life/safety/major supply emergency), and return strict JSON only.',
        input: [
          {
            type: 'image',
            mime_type: rawMime,
            data: cleanedBase64,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                description: 'Concise 4 to 9 word problem title suitable for a city map pin.',
              },
              category: {
                type: 'string',
                enum: VALID_CATEGORIES,
              },
              priority: {
                type: 'string',
                enum: VALID_PRIORITIES,
              },
              severityScore: {
                type: 'integer',
                description: 'Criticality score from 1 (minor) to 10 (urgent emergency).',
              },
              critique: {
                type: 'string',
                description:
                  '2 sentences assessing visible damage, water loss/safety risk, and why it has this criticality level.',
              },
              recommendedAction: {
                type: 'string',
                description: 'One short immediate recommended response step.',
              },
              isRelevantIssue: {
                type: 'boolean',
              },
            },
            required: [
              'title',
              'category',
              'priority',
              'severityScore',
              'critique',
              'recommendedAction',
              'isRelevantIssue',
            ],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'Gemini did not return an analysis. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawOutput) as {
        title?: string;
        category?: string;
        priority?: string;
        severityScore?: number;
        critique?: string;
        recommendedAction?: string;
        isRelevantIssue?: boolean;
      };

      const safeCategory = VALID_CATEGORIES.includes(parsed.category || '')
        ? parsed.category!
        : 'water_leakage';
      const safePriority = VALID_PRIORITIES.includes(parsed.priority || '')
        ? parsed.priority!
        : 'medium';
      const safeScore = Math.max(1, Math.min(10, Math.round(Number(parsed.severityScore) || 5)));

      res.json({
        title: String(parsed.title || 'Reported civic issue').trim().slice(0, 110),
        category: safeCategory,
        priority: safePriority,
        severityScore: safeScore,
        critique: String(parsed.critique || 'Visual inspection complete.').trim().slice(0, 480),
        recommendedAction: String(parsed.recommendedAction || 'Dispatch field team to inspect.').trim().slice(0, 200),
        isRelevantIssue: parsed.isRelevantIssue !== false,
      });
    } catch (err) {
      console.error('Gemini analyze-problem error:', err);
      const message = err instanceof Error ? err.message : 'Unable to analyze photo right now.';
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Gemini quota reached. Please try again shortly or check Settings > Secrets.',
        });
        return;
      }
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Please check your Gemini API key in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({ error: 'Photo analysis failed. Please try again.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jalora server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Jalora server:', err);
  process.exit(1);
});
