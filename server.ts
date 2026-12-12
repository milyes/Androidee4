import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

interface AnalyzeAudioRequestBody {
  recording?: {
    title?: string;
    fileName?: string;
    durationSeconds?: number;
    fileSizeMb?: number;
    sourceStream?: string;
    transcription?: string | null;
  };
  userPrompt?: string | null;
  audioBase64?: string | null;
  mimeType?: string | null;
}

function parseSection(text: string, headerStart: string, nextHeaderStarts: string[]): string {
  const startIdx = text.indexOf(headerStart);
  if (startIdx === -1) return '';
  const contentStart = startIdx + headerStart.length;
  let endIdx = text.length;
  for (const nextHeader of nextHeaderStarts) {
    const idx = text.indexOf(nextHeader, contentStart);
    if (idx !== -1 && idx < endIdx) {
      endIdx = idx;
    }
  }
  return text.slice(contentStart, endIdx).trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Audio Sync Hub' });
  });

  app.post('/api/gemini/analyze-audio', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        isSuccess: false,
        error: 'GEMINI_API_KEY is missing on the server environment.',
      });
      return;
    }

    const body = (req.body || {}) as AnalyzeAudioRequestBody;
    const rec = body.recording || {};
    const title = rec.title || 'Capture Vocale Z-CORE';
    const fileName = rec.fileName || 'recording.wav';
    const durationSeconds = rec.durationSeconds ?? 0;
    const fileSizeMb = rec.fileSizeMb ?? 0;
    const sourceStream = rec.sourceStream || 'Micro Studio WebRTC';
    const existingTranscript = rec.transcription || '';

    const userInstruction =
      body.userPrompt && body.userPrompt.trim().length > 0
        ? body.userPrompt.trim()
        : 'Analyse complète, transcription fidèle et points clés de cette capture vocale.';

    const promptText = [
      'Tu es Gemini AI Audio Studio intégré dans Z-CORE Audio Sync Hub.',
      `Fichier audio: "${title}" (${fileName})`,
      `Durée: ${durationSeconds}s | Taille: ${fileSizeMb} MB | Source: ${sourceStream}`,
      existingTranscript ? `Contexte / transcription existante:\n${existingTranscript}` : '',
      `Instruction utilisateur: ${userInstruction}`,
      '',
      'Structure obligatoirement ta réponse en français avec exactement ces 3 sections Markdown:',
      '### 📌 RÉSUMÉ EXÉCUTIF',
      '(Synthèse claire et concise en 2-4 phrases)',
      '',
      '### 📝 TRANSCRIPTION ÉPURÉE',
      '(Transcription fidèle du contenu audio ou restitution structurée si seul le contexte est fourni)',
      '',
      '### 🔑 POINTS CLÉS & ACTIONS',
      '(Liste à puces des éléments essentiels et actions recommandées)',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contents =
        body.audioBase64 && body.mimeType
          ? [
              {
                role: 'user' as const,
                parts: [
                  {
                    inlineData: {
                      data: body.audioBase64,
                      mimeType: body.mimeType,
                    },
                  },
                  { text: promptText },
                ],
              },
            ]
          : promptText;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents,
      });

      const rawResponse = (response.text || '').trim();
      const summary =
        parseSection(rawResponse, '### 📌 RÉSUMÉ EXÉCUTIF', [
          '### 📝 TRANSCRIPTION ÉPURÉE',
          '### 🔑 POINTS CLÉS & ACTIONS',
        ]) || rawResponse;
      const transcription =
        parseSection(rawResponse, '### 📝 TRANSCRIPTION ÉPURÉE', ['### 🔑 POINTS CLÉS & ACTIONS']) ||
        existingTranscript;
      const keyPoints = parseSection(rawResponse, '### 🔑 POINTS CLÉS & ACTIONS', []);

      res.json({
        isSuccess: true,
        summary,
        transcription,
        keyPoints,
        rawResponse,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur Gemini API';
      console.error('[Gemini Analyze Audio Error]', message);
      res.status(502).json({
        isSuccess: false,
        error: message,
      });
    }
  });

  app.post('/api/ia22/ping-tunnel', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || (!rawUrl.startsWith('https://') && !rawUrl.startsWith('http://'))) {
      res.status(400).json({
        success: false,
        status: 400,
        latencyMs: 0,
        error: 'URL invalide. Utilisez http:// ou https://',
      });
      return;
    }

    const start = Date.now();
    try {
      const response = await fetch(rawUrl, {
        method: 'HEAD',
        signal: AbortSignal.timeout(4000),
      });
      const latencyMs = Date.now() - start;
      res.json({
        success: response.status >= 200 && response.status < 500,
        status: response.status,
        statusText: response.statusText || 'OK',
        latencyMs,
      });
    } catch (err) {
      const latencyMs = Date.now() - start;
      const errorMsg = err instanceof Error ? err.message : 'Timeout / Unreachable';
      res.json({
        success: false,
        status: 0,
        statusText: errorMsg,
        latencyMs,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Audio Sync Hub server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
