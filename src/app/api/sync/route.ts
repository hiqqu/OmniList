import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const LOCAL_STORE_FILE = path.join(process.cwd(), '.sync-store.json');

// Lightweight in-memory sliding-window rate limiter to mitigate sync code brute-forcing
const syncRateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

function checkRateLimit(req: NextRequest): boolean {
  const fwd = req.headers.get('x-forwarded-for');
  const ip = fwd ? fwd.split(',')[0].trim() : 'local';
  const now = Date.now();
  const entry = syncRateMap.get(ip);

  if (!entry || now > entry.resetAt) {
    syncRateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function getLocalStore(): Promise<Record<string, any>> {
  if (fs.existsSync(LOCAL_STORE_FILE)) {
    const content = await fs.promises.readFile(LOCAL_STORE_FILE, 'utf-8');
    return JSON.parse(content);
  }
  return {};
}

async function saveLocalStore(data: Record<string, any>): Promise<void> {
  await fs.promises.writeFile(LOCAL_STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function GET() {
  const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const isCloudConfigured = Boolean(kvUrl && kvToken);

  return NextResponse.json({
    isConfigured: true,
    isCloudConfigured,
    mode: isCloudConfigured ? 'cloud' : 'local',
    provider: isCloudConfigured
      ? process.env.UPSTASH_REDIS_REST_URL
        ? 'Upstash Redis'
        : 'Vercel KV'
      : 'Lokaler Server',
  });
}

export async function POST(req: NextRequest) {
  try {
    if (!checkRateLimit(req)) {
      return NextResponse.json(
        { error: 'Zu viele Sync-Anfragen. Bitte warte kurz und versuche es erneut.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { action, code, data, itemCount: explicitItemCount } = body;

    const syncCode = (code || '').trim().toUpperCase();
    if (!syncCode || syncCode.length < 4) {
      return NextResponse.json(
        { error: 'Der Sync-Code muss mindestens 4 Zeichen lang sein (z. B. OMNI-7821-XK92).' },
        { status: 400 }
      );
    }

    const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    const isCloudConfigured = Boolean(kvUrl && kvToken);

    const redisKey = `omnilist:sync:${syncCode}`;
    const legacyRedisKey = `omnitrack:sync:${syncCode}`;

    if (action === 'push') {
      if (!data) {
        return NextResponse.json({ error: 'Keine Daten zum Sichern übergeben.' }, { status: 400 });
      }

      const isEncrypted = Boolean(data.encrypted === true);
      const count =
        typeof explicitItemCount === 'number'
          ? explicitItemCount
          : Array.isArray(data.media)
          ? data.media.length
          : 0;

      const payload = isEncrypted
        ? {
            encrypted: true,
            envelope: data,
            updatedAt: new Date().toISOString(),
            itemCount: count,
          }
        : {
            media: data.media || [],
            sequels: data.sequels || [],
            customLists: data.customLists || [],
            dismissedSequels: data.dismissedSequels || [],
            integrations: data.integrations || {},
            updatedAt: new Date().toISOString(),
            itemCount: count,
          };

      if (isCloudConfigured && kvUrl && kvToken) {
        const putRes = await fetch(`${kvUrl}/set/${encodeURIComponent(redisKey)}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${kvToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!putRes.ok) {
          throw new Error(`Cloud-Datenbank-Fehler (${putRes.status}): ${putRes.statusText}`);
        }

        return NextResponse.json({
          success: true,
          mode: 'cloud',
          encrypted: isEncrypted,
          message: `Erfolgreich in der Cloud gesichert (${count} Medien${isEncrypted ? ', E2E-verschlüsselt' : ''}). Auf jedem beliebigen Gerät abrufbar.`,
          updatedAt: payload.updatedAt,
        });
      } else {
        try {
          const store = await getLocalStore();
          store[syncCode] = payload;
          await saveLocalStore(store);
        } catch (fsErr) {
          console.error('Failed to persist local sync store:', fsErr);
          return NextResponse.json(
            {
              error:
                'Lokales Speichern auf diesem Server nicht möglich (z. B. Read-Only-Dateisystem auf Vercel). Bitte Upstash Redis oder Vercel KV konfigurieren.',
            },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          mode: 'local',
          encrypted: isEncrypted,
          message: `Erfolgreich auf deinem Server gesichert (${count} Medien${isEncrypted ? ', E2E-verschlüsselt' : ''}). Geräte im selben Netzwerk können diesen Code abrufen.`,
          updatedAt: payload.updatedAt,
        });
      }
    }

    if (action === 'pull') {
      let parsedData: any = null;

      if (isCloudConfigured && kvUrl && kvToken) {
        const getRes = await fetch(`${kvUrl}/get/${encodeURIComponent(redisKey)}`, {
          headers: {
            Authorization: `Bearer ${kvToken}`,
          },
        });

        if (!getRes.ok) {
          throw new Error(`Cloud-Datenbank-Fehler (${getRes.status}): ${getRes.statusText}`);
        }

        let rawResult = await getRes.json();
        if (!rawResult || rawResult.result === null || rawResult.result === undefined) {
          const legacyRes = await fetch(`${kvUrl}/get/${encodeURIComponent(legacyRedisKey)}`, {
            headers: {
              Authorization: `Bearer ${kvToken}`,
            },
          });
          if (legacyRes.ok) {
            rawResult = await legacyRes.json();
          }
        }

        if (rawResult && rawResult.result !== null && rawResult.result !== undefined) {
          let current = rawResult.result;
          while (typeof current === 'string') {
            try {
              current = JSON.parse(current);
            } catch {
              break;
            }
          }
          parsedData = current;
        }
      }

      if (!parsedData) {
        try {
          const store = await getLocalStore();
          if (store[syncCode]) {
            let current = store[syncCode];
            while (typeof current === 'string') {
              try {
                current = JSON.parse(current);
              } catch {
                break;
              }
            }
            parsedData = current;
          }
        } catch {
          // Local store unreadable or missing
        }
      }

      if (!parsedData) {
        return NextResponse.json(
          {
            error: `Unter dem Code "${syncCode}" wurde noch kein Backup gefunden. Bitte zuerst auf dem Hauptgerät sichern.`,
          },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        data: parsedData,
        mode: isCloudConfigured ? 'cloud' : 'local',
        message: `Erfolgreich geladen (${parsedData.itemCount ?? parsedData.media?.length ?? 0} Medien).`,
      });
    }

    return NextResponse.json({ error: 'Ungültige Aktion. Bitte "push" oder "pull" angeben.' }, { status: 400 });
  } catch (error: any) {
    console.error('Sync route error:', error);
    return NextResponse.json(
      { error: error.message || 'Serverfehler beim Synchronisieren.' },
      { status: 500 }
    );
  }
}
