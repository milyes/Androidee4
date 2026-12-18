import express, { Request, Response } from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

const OAUTH_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
];

const SESSION_COOKIE_NAME = 'ash_oauth_sid';

interface OAuthUserInfo {
  sub?: string;
  email: string;
  name: string;
  picture: string | null;
}

interface OAuthSessionRecord {
  id: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  scopes: string[];
  user: OAuthUserInfo;
  createdAt: number;
}

interface PendingOAuthState {
  createdAt: number;
  redirectUri: string;
}

const oauthSessions = new Map<string, OAuthSessionRecord>();
const pendingOAuthStates = new Map<string, PendingOAuthState>();

function getOAuthCredentials(): { clientId: string; clientSecret: string } {
  const clientId = (
    process.env.GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_OAUTH_CLIENT_ID ||
    process.env.OAUTH_CLIENT_ID ||
    ''
  ).trim();
  const clientSecret = (
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.GOOGLE_OAUTH_CLIENT_SECRET ||
    process.env.OAUTH_CLIENT_SECRET ||
    ''
  ).trim();
  return { clientId, clientSecret };
}

function getRequestOrigin(req: Request): string {
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const host = forwardedHost || req.get('host');
  const proto = forwardedProto || req.protocol || 'https';
  if (host) {
    return `${proto}://${host}`;
  }
  return (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
}

function getOAuthRedirectUri(req: Request): string {
  const explicit = (
    process.env.GOOGLE_REDIRECT_URI ||
    process.env.GOOGLE_OAUTH_REDIRECT_URI ||
    process.env.OAUTH_REDIRECT_URI ||
    ''
  ).trim();
  if (explicit) return explicit;
  return `${getRequestOrigin(req)}/api/auth/google/callback`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        result[k] = decodeURIComponent(v);
      } catch {
        result[k] = v;
      }
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, sessionId: string) {
  const origin = getRequestOrigin(req);
  const isHttps = origin.startsWith('https://');
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=604800',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const origin = getRequestOrigin(req);
  const isHttps = origin.startsWith('https://');
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function cleanupExpiredStates() {
  const now = Date.now();
  for (const [key, entry] of pendingOAuthStates.entries()) {
    if (now - entry.createdAt > 10 * 60 * 1000) {
      pendingOAuthStates.delete(key);
    }
  }
}

function serializeSessionPublic(session: OAuthSessionRecord | null, oauthConfigured: boolean) {
  if (!session) {
    return {
      oauthConfigured,
      connected: false,
      email: null,
      name: null,
      picture: null,
      scopes: [],
      expiresAt: null,
      hasDriveReadScope: false,
      hasDriveWriteScope: false,
    };
  }
  const hasDriveReadScope = session.scopes.some(
    (s) =>
      s.includes('drive.metadata.readonly') ||
      s.includes('drive.readonly') ||
      s.includes('drive.file') ||
      s === 'https://www.googleapis.com/auth/drive'
  );
  const hasDriveWriteScope = session.scopes.some(
    (s) => s.includes('drive.file') || s === 'https://www.googleapis.com/auth/drive'
  );
  return {
    oauthConfigured,
    connected: true,
    email: session.user.email,
    name: session.user.name,
    picture: session.user.picture,
    scopes: session.scopes,
    expiresAt: session.expiresAt,
    hasDriveReadScope,
    hasDriveWriteScope,
  };
}

async function getValidOAuthSession(req: Request): Promise<OAuthSessionRecord | null> {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const session = oauthSessions.get(sid);
  if (!session) return null;

  if (Date.now() < session.expiresAt - 60_000) {
    return session;
  }

  if (!session.refreshToken) {
    return session;
  }

  const { clientId, clientSecret } = getOAuthCredentials();
  if (!clientId || !clientSecret) {
    return session;
  }

  try {
    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: session.refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (tokenResp.ok) {
      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (tokenData.access_token) {
        session.accessToken = tokenData.access_token;
        session.expiresAt = Date.now() + (tokenData.expires_in || 3600) * 1000;
        if (tokenData.scope) {
          session.scopes = tokenData.scope.split(/\s+/).filter(Boolean);
        }
        return session;
      }
    } else if (tokenResp.status === 400 || tokenResp.status === 401) {
      oauthSessions.delete(sid);
      return null;
    }
  } catch (err) {
    console.error('[OAuth Refresh Error]', err instanceof Error ? err.message : err);
  }

  return session;
}

function renderOAuthCallbackHtml(payload: {
  ok: boolean;
  session?: ReturnType<typeof serializeSessionPublic>;
  error?: string;
}): string {
  const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
  const title = payload.ok ? 'Google OAuth2 Connecté' : 'Erreur Google OAuth2';
  const heading = payload.ok
    ? `Connecté : ${payload.session?.email || 'Compte Google'}`
    : 'Connexion Google impossible';
  const subtext = payload.ok
    ? 'Synchronisation Audio Sync Hub prête. Cette fenêtre va se fermer automatiquement.'
    : payload.error || 'Autorisation refusée ou expirée.';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #070b14;
      color: #e2e8f0;
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
    }
    .card {
      max-width: 420px;
      width: 100%;
      background: #0f172a;
      border: 1px solid ${payload.ok ? 'rgba(16,185,129,0.45)' : 'rgba(239,68,68,0.45)'};
      border-radius: 16px;
      padding: 24px;
      text-align: center;
    }
    h1 { font-size: 18px; margin: 0 0 8px; color: ${payload.ok ? '#34d399' : '#f87171'}; }
    p { font-size: 13px; line-height: 1.5; color: #94a3b8; margin: 0 0 18px; }
    a {
      display: inline-block;
      padding: 10px 18px;
      border-radius: 10px;
      background: #38bdf8;
      color: #020617;
      font-weight: 700;
      font-size: 13px;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${heading.replace(/</g, '&lt;')}</h1>
    <p>${subtext.replace(/</g, '&lt;')}</p>
    <a href="/">Retour à Audio Sync Hub</a>
  </div>
  <script>
    (function() {
      var data = ${serialized};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(
            data.ok
              ? { type: 'GOOGLE_OAUTH_SUCCESS', session: data.session }
              : { type: 'GOOGLE_OAUTH_ERROR', error: data.error },
            window.location.origin
          );
          setTimeout(function() { window.close(); }, 450);
          return;
        }
      } catch (e) {}
      if (data.ok) {
        setTimeout(function() { window.location.replace('/'); }, 900);
      }
    })();
  </script>
</body>
</html>`;
}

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
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    const { clientId, clientSecret } = getOAuthCredentials();
    res.json({
      status: 'ok',
      service: 'Audio Sync Hub',
      oauthConfigured: Boolean(clientId && clientSecret),
    });
  });

  // --- Google OAuth 2.0 Endpoints ---
  app.get('/api/auth/google/session', async (req, res) => {
    const { clientId, clientSecret } = getOAuthCredentials();
    const oauthConfigured = Boolean(clientId && clientSecret);
    const session = await getValidOAuthSession(req);
    res.json(serializeSessionPublic(session, oauthConfigured));
  });

  app.get('/api/auth/google/url', (req, res) => {
    const { clientId, clientSecret } = getOAuthCredentials();
    if (!clientId || !clientSecret) {
      res.status(503).json({
        error: 'OAUTH_NOT_CONFIGURED',
        message:
          'Google OAuth2 client credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not available on the server.',
      });
      return;
    }

    cleanupExpiredStates();
    const state = crypto.randomBytes(24).toString('hex');
    const redirectUri = getOAuthRedirectUri(req);
    pendingOAuthStates.set(state, {
      createdAt: Date.now(),
      redirectUri,
    });

    const loginHint =
      typeof req.query.loginHint === 'string' ? req.query.loginHint.trim() : '';

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: OAUTH_SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
      state,
    });
    if (loginHint && loginHint.includes('@')) {
      params.set('login_hint', loginHint);
    }

    res.json({
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      redirectUri,
      oauthConfigured: true,
    });
  });

  const handleOAuthCallback = async (req: Request, res: Response) => {
    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    if (errorParam) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml({ ok: false, error: `Google OAuth: ${errorParam}` }));
      return;
    }

    const pendingState = state ? pendingOAuthStates.get(state) : undefined;
    if (!code || !state || !pendingState) {
      res.status(400).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          error: 'État OAuth2 invalide ou expiré. Veuillez relancer la connexion Google.',
        })
      );
      return;
    }
    pendingOAuthStates.delete(state);

    const { clientId, clientSecret } = getOAuthCredentials();
    if (!clientId || !clientSecret) {
      res.status(503).type('html').send(
        renderOAuthCallbackHtml({
          ok: false,
          error: 'Identifiants OAuth2 serveur manquants.',
        })
      );
      return;
    }

    try {
      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: pendingState.redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokenJson = (await tokenResp.json()) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
        error?: string;
        error_description?: string;
      };

      if (!tokenResp.ok || !tokenJson.access_token) {
        res.status(400).type('html').send(
          renderOAuthCallbackHtml({
            ok: false,
            error:
              tokenJson.error_description ||
              tokenJson.error ||
              'Échec échange du code OAuth2.',
          })
        );
        return;
      }

      const userInfoResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (!userInfoResp.ok) {
        res.status(400).type('html').send(
          renderOAuthCallbackHtml({
            ok: false,
            error: 'Impossible de récupérer le profil utilisateur Google.',
          })
        );
        return;
      }

      const profile = (await userInfoResp.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
      };

      if (!profile.email) {
        res.status(400).type('html').send(
          renderOAuthCallbackHtml({
            ok: false,
            error: 'Adresse e-mail Google non retournée.',
          })
        );
        return;
      }

      const sessionId = crypto.randomBytes(24).toString('hex');
      const scopes = (tokenJson.scope || OAUTH_SCOPES.join(' ')).split(/\s+/).filter(Boolean);
      const record: OAuthSessionRecord = {
        id: sessionId,
        accessToken: tokenJson.access_token,
        refreshToken: tokenJson.refresh_token || null,
        expiresAt: Date.now() + (tokenJson.expires_in || 3600) * 1000,
        scopes,
        user: {
          sub: profile.sub,
          email: profile.email,
          name: profile.name || profile.email.split('@')[0],
          picture: profile.picture || null,
        },
        createdAt: Date.now(),
      };
      oauthSessions.set(sessionId, record);
      setSessionCookie(req, res, sessionId);

      res
        .status(200)
        .type('html')
        .send(
          renderOAuthCallbackHtml({
            ok: true,
            session: serializeSessionPublic(record, true),
          })
        );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur callback OAuth2';
      res.status(500).type('html').send(renderOAuthCallbackHtml({ ok: false, error: msg }));
    }
  };

  app.get('/api/auth/google/callback', handleOAuthCallback);
  app.get('/auth/google/callback', handleOAuthCallback);

  app.post('/api/auth/google/logout', async (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[SESSION_COOKIE_NAME];
    if (sid) {
      const session = oauthSessions.get(sid);
      if (session?.accessToken) {
        void fetch(
          `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(session.accessToken)}`,
          { method: 'POST' }
        ).catch(() => {});
      }
      oauthSessions.delete(sid);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // --- Google Drive API v3 Endpoints ---
  app.get('/api/drive/files', async (req, res) => {
    const session = await getValidOAuthSession(req);
    if (!session) {
      res.status(401).json({
        error: 'GOOGLE_AUTH_REQUIRED',
        message: 'Veuillez connecter votre compte Google via OAuth 2.0 pour lister Google Drive.',
      });
      return;
    }

    try {
      const filesUrl = new URL('https://www.googleapis.com/drive/v3/files');
      filesUrl.searchParams.set('q', 'trashed = false');
      filesUrl.searchParams.set('pageSize', '50');
      filesUrl.searchParams.set('orderBy', 'modifiedTime desc');
      filesUrl.searchParams.set(
        'fields',
        'files(id,name,mimeType,size,modifiedTime,webViewLink,parents)'
      );

      const [driveResp, aboutResp] = await Promise.all([
        fetch(filesUrl.toString(), {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        }),
        fetch(
          'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive)',
          { headers: { Authorization: `Bearer ${session.accessToken}` } }
        ),
      ]);

      const driveJson = (await driveResp.json()) as {
        files?: Array<{
          id: string;
          name: string;
          mimeType?: string;
          size?: string;
          modifiedTime?: string;
          webViewLink?: string;
        }>;
        error?: { message?: string; code?: number };
      };

      if (!driveResp.ok) {
        res.status(driveResp.status).json({
          error: 'GOOGLE_DRIVE_API_ERROR',
          message: driveJson.error?.message || `HTTP ${driveResp.status} Google Drive API`,
        });
        return;
      }

      let storageQuota: { limit?: string; usage?: string; usageInDrive?: string } | null = null;
      if (aboutResp.ok) {
        const aboutJson = (await aboutResp.json()) as {
          storageQuota?: { limit?: string; usage?: string; usageInDrive?: string };
        };
        storageQuota = aboutJson.storageQuota || null;
      }

      const files = (driveJson.files || []).map((f) => ({
        id: f.id,
        name: f.name,
        sizeBytes: Number(f.size || 0),
        modifiedTime: f.modifiedTime || new Date().toISOString(),
        mimeType: f.mimeType || 'application/octet-stream',
        folderPath: 'gdrive:/',
        webViewLink: f.webViewLink,
      }));

      res.json({
        connected: true,
        email: session.user.email,
        files,
        storageQuota,
        scopes: session.scopes,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur réseau Google Drive';
      res.status(502).json({ error: 'GOOGLE_DRIVE_FETCH_FAILED', message });
    }
  });

  app.post('/api/drive/sync', async (req, res) => {
    const session = await getValidOAuthSession(req);
    if (!session) {
      res.status(401).json({
        error: 'GOOGLE_AUTH_REQUIRED',
        message: 'Connectez votre compte Google via OAuth 2.0 avant de synchroniser.',
      });
      return;
    }

    const fileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim()
        : 'audio_capture.webm';
    const mimeType =
      typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()
        ? req.body.mimeType.trim()
        : 'audio/webm';
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';

    const hasWriteScope = session.scopes.some(
      (s) => s.includes('drive.file') || s === 'https://www.googleapis.com/auth/drive'
    );

    if (!hasWriteScope) {
      res.status(403).json({
        error: 'DRIVE_READONLY_SCOPE',
        email: session.user.email,
        scopes: session.scopes,
        message:
          'Session Google connectée avec accès lecture métadonnées uniquement (drive.metadata.readonly). Le téléversement vers Drive nécessite l’autorisation drive.file.',
      });
      return;
    }

    if (!audioBase64) {
      res.status(400).json({
        error: 'MISSING_AUDIO_BLOB',
        message: 'Aucun flux binaire audio réel n’est attaché à cet enregistrement.',
      });
      return;
    }

    try {
      const boundary = `ash_boundary_${crypto.randomBytes(12).toString('hex')}`;
      const metadataPart = JSON.stringify({
        name: fileName,
        mimeType,
        description: 'Uploaded from Audio Sync Hub (Mode Réel)',
      });
      const fileBuffer = Buffer.from(audioBase64, 'base64');

      const preamble = Buffer.from(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
        'utf-8'
      );
      const epilogue = Buffer.from(`\r\n--${boundary}--`, 'utf-8');
      const bodyBuffer = Buffer.concat([preamble, fileBuffer, epilogue]);

      const uploadResp = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,mimeType,modifiedTime,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: bodyBuffer,
        }
      );

      const uploadJson = (await uploadResp.json()) as {
        id?: string;
        name?: string;
        size?: string;
        mimeType?: string;
        modifiedTime?: string;
        webViewLink?: string;
        error?: { message?: string };
      };

      if (!uploadResp.ok || !uploadJson.id) {
        res.status(uploadResp.status).json({
          error: 'GOOGLE_DRIVE_UPLOAD_ERROR',
          message: uploadJson.error?.message || `HTTP ${uploadResp.status} upload Drive`,
        });
        return;
      }

      res.json({
        ok: true,
        file: {
          id: uploadJson.id,
          name: uploadJson.name || fileName,
          sizeBytes: Number(uploadJson.size || fileBuffer.length),
          modifiedTime: uploadJson.modifiedTime || new Date().toISOString(),
          mimeType: uploadJson.mimeType || mimeType,
          folderPath: 'gdrive:/',
          webViewLink: uploadJson.webViewLink,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur upload Google Drive';
      res.status(502).json({ error: 'GOOGLE_DRIVE_UPLOAD_FAILED', message });
    }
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
