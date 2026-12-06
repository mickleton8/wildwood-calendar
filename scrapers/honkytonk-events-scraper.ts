/**
 * Wildwood's Honky Tonk Saloon Official Events Scraper & Vision AI Synchronizer
 * Source: https://www.honkytonkww.com/events1 (Wix site publishing calendar/event flyers)
 *
 * Run via: `npm run scrape:honkytonk`
 * Fetches the official Honky Tonk events page, locates the current event calendar
 * poster image(s), extracts upcoming live music & special events via Gemini Vision,
 * and idempotently upserts them into Supabase `calendar_occurrences` (preserving
 * `is_exception = true` overrides and attaching the official flyer URL for verification).
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const HONKY_TONK_VENUE_ID = '11111111-1111-1111-1111-111111111126';
const HONKY_TONK_EVENTS_URL = 'https://www.honkytonkww.com/events1';
const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite'];

type EventCategory = 'happy_hour' | 'daily_special' | 'live_music' | 'trivia_event';

type FilterTag =
  | 'draft_beer'
  | 'cans_bottles'
  | 'crushes'
  | 'margaritas'
  | 'cocktails'
  | 'wine'
  | 'shots'
  | 'byob'
  | 'wings'
  | 'tacos'
  | 'oysters_clams'
  | 'burgers_sandwiches'
  | 'pizza'
  | 'half_price_apps'
  | 'live_band'
  | 'acoustic_solo'
  | 'dj'
  | 'irish_music'
  | 'trivia_bingo'
  | 'no_cover'
  | 'outdoor_deck';

const VALID_TAGS = new Set<FilterTag>([
  'draft_beer',
  'cans_bottles',
  'crushes',
  'margaritas',
  'cocktails',
  'wine',
  'shots',
  'byob',
  'wings',
  'tacos',
  'oysters_clams',
  'burgers_sandwiches',
  'pizza',
  'half_price_apps',
  'live_band',
  'acoustic_solo',
  'dj',
  'irish_music',
  'trivia_bingo',
  'no_cover',
  'outdoor_deck',
]);

interface VisionExtractedEvent {
  occurrence_date: string; // YYYY-MM-DD
  category: EventCategory;
  title: string;
  performer_name?: string | null;
  start_time: string; // HH:MM (24h)
  end_time: string; // HH:MM (24h)
  end_time_label?: string | null;
  deals_summary?: string[];
  tags?: string[];
  cover_charge?: string;
  notes?: string;
}

function loadEnvFallback() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getEasternToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getEasternOffsetForDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
  const tzName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    timeZoneName: 'short',
  }).format(probe);
  return tzName.includes('EDT') ? '-04:00' : '-05:00';
}

function findCalendarPosterUrl(html: string): { fetchUrl: string; displayUrl: string; alt: string } {
  // Prefer an <img> tag whose alt mentions Calendar / Events / Schedule / Music
  const imgRegex = /<img[^>]*>/gi;
  const imgs = html.match(imgRegex) || [];
  for (const tag of imgs) {
    const altMatch = tag.match(/alt="([^"]*)"/i);
    const srcMatch = tag.match(/src="([^"]*)"/i);
    const alt = altMatch?.[1] || '';
    const src = srcMatch?.[1] || '';
    if (
      src.includes('static.wixstatic.com/media/') &&
      /calendar|events|music|lineup|schedule/i.test(alt)
    ) {
      const mediaMatch = src.match(/(https:\/\/static\.wixstatic\.com\/media\/[^/]+)/i);
      const baseMediaUrl = mediaMatch ? mediaMatch[1] : src;
      // Use Wix's crisp resized endpoint (~1000px wide) so Gemini Vision gets fast, sharp text
      const resizedUrl = `${baseMediaUrl}/v1/fit/w_1200,h_1800,q_90/calendar.jpg`;
      return { fetchUrl: resizedUrl, displayUrl: resizedUrl, alt };
    }
  }

  // Fallback: pick the first non-icon ad6ad0_ Wix media file
  const mediaMatch = html.match(/https:\/\/static\.wixstatic\.com\/media\/ad6ad0_[a-f0-9]+~mv2\.(?:jpg|jpeg|png)/i);
  if (mediaMatch) {
    const resizedUrl = `${mediaMatch[0]}/v1/fit/w_1200,h_1800,q_90/calendar.jpg`;
    return { fetchUrl: resizedUrl, displayUrl: resizedUrl, alt: 'Honky Tonk Events Flyer' };
  }

  throw new Error('Could not find an event calendar flyer image on honkytonkww.com/events1');
}

async function extractEventsWithGeminiVision(
  imageBase64: string,
  mimeType: string,
  todayStr: string,
  apiKey: string
): Promise<VisionExtractedEvent[]> {
  const prompt = `You are extracting upcoming events from the official events calendar flyer for Wildwood's Honky Tonk Saloon (3800 Boardwalk, Wildwood, NJ — inside Wildwood's Boardwalk Mall).
Today's date in America/New_York is ${todayStr} (year ${todayStr.slice(0, 4)}).

Extract EVERY event on the calendar poster whose date is ON OR AFTER ${todayStr}.
Return ONLY a valid JSON array of event objects (no markdown fences, no commentary). Each object must have:
- "occurrence_date": exact "YYYY-MM-DD" (resolve month/day using ${todayStr.slice(0, 4)}, or next year if Jan/Feb after Dec)
- "category": one of "live_music", "daily_special", "happy_hour", "trivia_event"
  - Use "live_music" for bands, duos, solo musicians, DJs, line dancing nights, and comedy/drag shows (e.g. Aunt Mary Pat, Megan Knight, Jeremiah James, Misguided, Josh Duo, Animal House).
  - Use "daily_special" for Sip & Shop, Paint N' Sip, workshops (Ceramic Tree, Chunky Loops), and Kids NYE Party.
- "title": clean concise event title prefixed with "Honky Tonk " (e.g., "Honky Tonk Live Band: Jeremiah James", "Honky Tonk Live Music: Josh Duo", "Honky Tonk Comedy: Aunt Mary Pat", "Honky Tonk Miracle at the Mall: Sip & Shop")
- "performer_name": performer/band/host name if live entertainment, otherwise null
- "start_time": 24-hour "HH:MM" (e.g. "19:00" for 7PM, "13:00" for 1PM, "18:30" for 6:30PM)
- "end_time": 24-hour "HH:MM" (if poster says "12AM" or midnight, use "23:59" and set end_time_label to "12:00 AM"; if only a start time like "@1PM" or "@7PM" is listed, estimate +2.5 to +3 hours)
- "end_time_label": string like "12:00 AM" or "Late" if open-ended/midnight, otherwise null
- "deals_summary": array of 1-3 short strings describing highlights from the flyer (e.g., ["Live Country & Rock Band", "Miracle at the Mall Holiday Bar", "Boardwalk Mall • 3800 Boardwalk"])
- "tags": array chosen ONLY from: ["draft_beer","cans_bottles","crushes","margaritas","cocktails","wine","shots","wings","tacos","burgers_sandwiches","live_band","acoustic_solo","dj","trivia_bingo","no_cover"]
- "cover_charge": "No Cover" unless clearly ticketed (e.g. "Ticketed Show" for Aunt Mary Pat / workshops)
- "notes": brief 1-sentence note citing honkytonkww.com/events1.`;

  let lastError = '';
  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(35000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });
    } catch (err) {
      lastError = `${model}: ${(err as Error).message}`;
      console.warn(`⚠️ Gemini model ${model} timed out or errored, trying fallback...`);
      continue;
    }

    if (!res.ok) {
      lastError = `${model}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`;
      console.warn(`⚠️ Gemini model ${model} failed, trying fallback...`);
      continue;
    }

    const payload = (await res.json()) as any;
    const rawText: string =
      payload?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      console.log(`✨ Gemini (${model}) extracted ${parsed.length} upcoming Honky Tonk events.`);
      return parsed as VisionExtractedEvent[];
    }
  }

  throw new Error(`All Gemini Vision models failed: ${lastError}`);
}

async function runHonkyTonkSync() {
  loadEnvFallback();
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const geminiKey = process.env.VITE_GEMINI_API_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY');
  }
  if (!geminiKey) {
    throw new Error('Missing VITE_GEMINI_API_KEY (required for reading Honky Tonk calendar flyers)');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const today = getEasternToday();

  // Ensure Honky Tonk venue row in Supabase has official website URL & active flag
  await supabase
    .from('venues')
    .update({
      website_url: HONKY_TONK_EVENTS_URL,
      is_year_round: true,
      is_active: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', HONKY_TONK_VENUE_ID);

  console.log(`🌐 Fetching ${HONKY_TONK_EVENTS_URL}...`);
  const pageRes = await fetch(HONKY_TONK_EVENTS_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WildwoodPulseBot/1.0)' },
  });
  if (!pageRes.ok) {
    throw new Error(`Failed to fetch Honky Tonk events page: HTTP ${pageRes.status}`);
  }
  const html = await pageRes.text();

  const poster = findCalendarPosterUrl(html);
  console.log(`🖼️ Found calendar poster: "${poster.alt}" (${poster.fetchUrl})`);

  const imgRes = await fetch(poster.fetchUrl);
  if (!imgRes.ok) {
    throw new Error(`Failed to download Honky Tonk calendar poster: HTTP ${imgRes.status}`);
  }
  const mimeType = imgRes.headers.get('content-type') || 'image/jpeg';
  const imgBuf = Buffer.from(await imgRes.arrayBuffer());
  console.log(`📥 Downloaded poster (${Math.round(imgBuf.length / 1024)} KB), sending to Gemini Vision...`);

  const extracted = await extractEventsWithGeminiVision(
    imgBuf.toString('base64'),
    mimeType,
    today,
    geminiKey
  );

  // Normalize, filter to >= today, and deduplicate
  const deduped = new Map<string, VisionExtractedEvent & { start_at: string; end_at: string }>();
  for (const ev of extracted) {
    if (!ev.occurrence_date || !/^\d{4}-\d{2}-\d{2}$/.test(ev.occurrence_date)) continue;
    if (ev.occurrence_date < today) continue;

    const startTime = /^\d{2}:\d{2}$/.test(ev.start_time || '') ? ev.start_time : '19:00';
    let endTime = /^\d{2}:\d{2}$/.test(ev.end_time || '') ? ev.end_time : '23:00';
    if (endTime <= startTime) endTime = '23:59';

    const offset = getEasternOffsetForDate(ev.occurrence_date);
    const start_at = `${ev.occurrence_date}T${startTime}:00${offset}`;
    const end_at = `${ev.occurrence_date}T${endTime}:00${offset}`;
    const cleanTitle = (ev.title || '').trim();
    if (!cleanTitle) continue;

    const key = `${ev.occurrence_date}::${cleanTitle.toLowerCase()}`;
    if (!deduped.has(key)) {
      deduped.set(key, { ...ev, title: cleanTitle, start_time: startTime, end_time: endTime, start_at, end_at });
    }
  }

  const normalized = Array.from(deduped.values());

  // Query ALL existing one-off start_at slots across all venues from today onward so we never
  // collide with `uq_rule_occurrence_date unique nulls not distinct (recurring_rule_id, occurrence_date, start_at)`
  const { data: allOneOffs } = await supabase
    .from('calendar_occurrences')
    .select('occurrence_date, start_at, venue_id')
    .is('recurring_rule_id', null)
    .gte('occurrence_date', today);

  const occupiedSlots = new Set<string>();
  for (const row of allOneOffs || []) {
    if (row.venue_id !== HONKY_TONK_VENUE_ID) {
      occupiedSlots.add(`${row.occurrence_date}::${new Date(row.start_at).toISOString()}`);
    }
  }

  for (const item of normalized) {
    let sec = 26; // Venue-specific base offset for Honky Tonk (..126)
    while (sec < 59) {
      const candidate = item.start_at.replace(/:00([+-]\d{2}:\d{2})$/, `:${String(sec).padStart(2, '0')}$1`);
      const isoKey = `${item.occurrence_date}::${new Date(candidate).toISOString()}`;
      if (!occupiedSlots.has(isoKey)) {
        item.start_at = candidate;
        occupiedSlots.add(isoKey);
        break;
      }
      sec++;
    }
  }

  // Query existing one-off Honky Tonk occurrences from today onward for idempotent upsert
  // Match by (occurrence_date, category, HH:MM) so slight LLM title phrasing differences never create duplicates
  const { data: existingRows, error: fetchErr } = await supabase
    .from('calendar_occurrences')
    .select('id, occurrence_date, category, start_at, is_exception')
    .eq('venue_id', HONKY_TONK_VENUE_ID)
    .is('recurring_rule_id', null)
    .gte('occurrence_date', today);

  if (fetchErr) {
    throw new Error(`Supabase fetch error: ${fetchErr.message}`);
  }

  const getWallHHMM = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/New_York',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));

  const existingBySlot = new Map<string, { id: string; is_exception: boolean }>();
  for (const row of existingRows || []) {
    const slot = `${row.occurrence_date}::${row.category}::${getWallHHMM(row.start_at)}`;
    existingBySlot.set(slot, {
      id: row.id,
      is_exception: Boolean(row.is_exception),
    });
  }

  let inserted = 0;
  let updated = 0;
  let skippedExceptions = 0;

  for (const item of normalized) {
    const validCategory: EventCategory =
      item.category === 'live_music' ||
      item.category === 'daily_special' ||
      item.category === 'happy_hour' ||
      item.category === 'trivia_event'
        ? item.category
        : 'live_music';

    const cleanTags = (Array.isArray(item.tags) ? item.tags : []).filter((t): t is FilterTag =>
      VALID_TAGS.has(t as FilterTag)
    );
    const deals =
      Array.isArray(item.deals_summary) && item.deals_summary.length > 0
        ? item.deals_summary
        : ['Miracle at the Mall • 3800 Boardwalk'];

    const slotKey = `${item.occurrence_date}::${validCategory}::${item.start_time}`;
    const existing = existingBySlot.get(slotKey);

    if (existing) {
      if (existing.is_exception) {
        skippedExceptions++;
        continue;
      }
      const { error: updErr } = await supabase
        .from('calendar_occurrences')
        .update({
          title: item.title,
          category: validCategory,
          performer_name: item.performer_name || null,
          start_at: item.start_at,
          end_at: item.end_at,
          end_time_label: item.end_time_label || null,
          deals_summary: deals,
          tags: cleanTags,
          cover_charge: item.cover_charge || 'No Cover',
          notes: item.notes || `Verified via ${HONKY_TONK_EVENTS_URL}`,
          flyer_image_url: poster.displayUrl,
          confidence_score: 0.96,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);

      if (updErr) {
        console.warn(`⚠️ Update failed for ${item.occurrence_date} ${item.title}: ${updErr.message}`);
      } else {
        updated++;
      }
    } else {
      const { error: insErr } = await supabase.from('calendar_occurrences').insert({
        venue_id: HONKY_TONK_VENUE_ID,
        recurring_rule_id: null,
        category: validCategory,
        title: item.title,
        performer_name: item.performer_name || null,
        occurrence_date: item.occurrence_date,
        start_at: item.start_at,
        end_at: item.end_at,
        end_time_label: item.end_time_label || null,
        deals_summary: deals,
        tags: cleanTags,
        cover_charge: item.cover_charge || 'No Cover',
        notes: item.notes || `Verified via ${HONKY_TONK_EVENTS_URL}`,
        flyer_image_url: poster.displayUrl,
        is_exception: false,
        is_cancelled: false,
        confidence_score: 0.96,
        updated_at: new Date().toISOString(),
      });

      if (insErr) {
        console.warn(`⚠️ Insert failed for ${item.occurrence_date} ${item.title}: ${insErr.message}`);
      } else {
        inserted++;
      }
    }
  }

  console.log(
    `🏁 Honky Tonk sync complete! Inserted: ${inserted}, Updated: ${updated}, Skipped exceptions: ${skippedExceptions}.`
  );
}

runHonkyTonkSync().catch((err) => {
  console.error('❌ Honky Tonk sync failed:', err);
  process.exit(1);
});
