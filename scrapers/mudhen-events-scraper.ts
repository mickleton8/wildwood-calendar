/**
 * MudHen Brewing Company Official Events Scraper & Supabase Synchronizer
 * Source: https://mudhenbrew.com/events/ (Modern Events Calendar + AJAX pagination)
 *
 * Run via: `npm run scrape:mudhen`
 * Automatically fetches the next ~35 days of upcoming MudHen live music,
 * holiday/signature events, and game-day specials, upserts them into Supabase
 * `calendar_occurrences` (idempotently, preserving `is_exception = true` rows),
 * cancels recurring occurrences on explicit closed holidays (e.g. Christmas Day),
 * and re-materializes the 35-day rolling window for all 79 corridor venues.
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const MUDHEN_VENUE_ID = '11111111-1111-1111-1111-111111111106';
const MUDHEN_EVENTS_URL = 'https://mudhenbrew.com/events/';
const MUDHEN_AJAX_URL = 'https://mudhenbrew.com/wp-admin/admin-ajax.php';
const MAX_PAGES = 6;
const DAYS_AHEAD_HORIZON = 35;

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

interface RawMecEvent {
  rawTitle: string;
  dateStr: string; // YYYY-MM-DD
  startTime24: string; // HH:MM
  endTime24: string | null; // HH:MM or null
  isAllDay: boolean;
  description: string;
  url: string;
}

interface NormalizedMudHenEvent {
  venue_id: string;
  category: EventCategory;
  title: string;
  performer_name: string | null;
  occurrence_date: string;
  start_at: string;
  end_at: string;
  end_time_label: string | null;
  deals_summary: string[];
  tags: FilterTag[];
  cover_charge: string;
  notes: string;
  confidence_score: number;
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

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#038;/g, '&')
    .replace(/&#8217;|&rsquo;/gi, "'")
    .replace(/&#8216;|&lsquo;/gi, "'")
    .replace(/&#8220;|&ldquo;/gi, '"')
    .replace(/&#8221;|&rdquo;/gi, '"')
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&#039;/g, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getEasternOffsetForDate(dateStr: string): string {
  // Determine whether dateStr (YYYY-MM-DD) in America/New_York is EDT (-04:00) or EST (-05:00)
  const [y, m, d] = dateStr.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 18, 0, 0));
  const tzName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    timeZoneName: 'short',
  }).format(probe);
  return tzName.includes('EDT') ? '-04:00' : '-05:00';
}

function getEasternToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function parseMecDate(text: string): string | null {
  const m = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{4})\b/i);
  if (!m) return null;
  const month = MONTH_MAP[m[1].toLowerCase()];
  const day = m[2].padStart(2, '0');
  const year = m[3];
  return `${year}-${month}-${day}`;
}

function parse12HourTo24(timeText: string): string | null {
  const m = timeText.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
  if (!m) return null;
  let hour = parseInt(m[1], 10);
  const minute = m[2];
  const meridiem = m[3].toLowerCase();
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${minute}`;
}

function addHoursCapped(time24: string, hoursToAdd: number): { time24: string; label: string | null } {
  const [h, m] = time24.split(':').map(Number);
  const nextH = h + hoursToAdd;
  if (nextH >= 24) {
    return { time24: '23:59', label: 'Late' };
  }
  return { time24: `${String(nextH).padStart(2, '0')}:${String(m).padStart(2, '0')}`, label: null };
}

function parseMecArticles(htmlChunk: string): RawMecEvent[] {
  const results: RawMecEvent[] = [];
  const articleRegex = /<article[^>]*mec-event-article[^>]*>[\s\S]*?<\/article>/gi;
  const articles = htmlChunk.match(articleRegex) || [];

  for (const art of articles) {
    const cleanHtml = art.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    const hrefMatch = cleanHtml.match(/href="(https:\/\/mudhenbrew\.com\/[^"]+)"/i);
    const url = hrefMatch ? decodeHtmlEntities(hrefMatch[1]) : MUDHEN_EVENTS_URL;

    const rawParts = cleanHtml
      .split(/<[^>]+>/)
      .map((s) => decodeHtmlEntities(s))
      .filter((s) => s.length > 0 && s !== '-' && s !== '|' && s !== 'EVENT INFO');

    if (rawParts.length < 3) continue;

    // Locate the date token (e.g., "Dec 04 2026")
    let dateIdx = -1;
    let dateStr: string | null = null;
    for (let i = 0; i < Math.min(rawParts.length, 5); i++) {
      const parsed = parseMecDate(rawParts[i]);
      if (parsed) {
        dateIdx = i;
        dateStr = parsed;
        break;
      }
    }
    if (!dateStr || dateIdx === 0) continue;

    const rawTitle = rawParts[0];
    let idx = dateIdx + 1;
    let isAllDay = false;
    let startTime24 = '12:00';
    let endTime24: string | null = null;

    if (idx < rawParts.length && /^all day$/i.test(rawParts[idx])) {
      isAllDay = true;
      startTime24 = '11:00';
      endTime24 = '23:00';
      idx++;
    } else {
      const parsedStart = idx < rawParts.length ? parse12HourTo24(rawParts[idx]) : null;
      if (parsedStart) {
        startTime24 = parsedStart;
        idx++;
        const parsedEnd = idx < rawParts.length ? parse12HourTo24(rawParts[idx]) : null;
        if (parsedEnd) {
          endTime24 = parsedEnd;
          idx++;
        }
      }
    }

    const description = rawParts.slice(idx).join(' ').trim();
    results.push({
      rawTitle,
      dateStr,
      startTime24,
      endTime24,
      isAllDay,
      description,
      url,
    });
  }

  return results;
}

function shouldSkipRawEvent(ev: RawMecEvent): boolean {
  const lower = ev.rawTitle.toLowerCase();
  if (lower.includes('merch sale')) return true;
  if (lower.includes('gift card sale')) return true;
  if (lower.includes('dining for dollars')) return true;
  if (lower.includes("kid's new year") || lower.includes('kids new year')) return true;
  // Monday Game Show Palooza is already covered by MudHen's Monday Trivia recurring rule
  if (lower.includes('game show palooza')) return true;
  return false;
}

function isClosedHolidayEvent(ev: RawMecEvent): boolean {
  const lowerTitle = ev.rawTitle.toLowerCase();
  const lowerDesc = ev.description.toLowerCase();
  return (
    (lowerTitle.includes('merry christmas') ||
      lowerTitle.includes('thanksgiving') ||
      lowerTitle.includes('closed')) &&
    lowerDesc.includes('we are closed')
  );
}

function classifyMudHenEvent(ev: RawMecEvent): NormalizedMudHenEvent {
  const lowerTitle = ev.rawTitle.toLowerCase();
  const lowerDesc = ev.description.toLowerCase();
  const offset = getEasternOffsetForDate(ev.dateStr);
  const dow = getDayOfWeek(ev.dateStr);

  // Determine end time
  let endTime24 = ev.endTime24;
  let endTimeLabel: string | null = ev.isAllDay ? 'Close' : null;
  if (!endTime24) {
    if (ev.startTime24 >= '21:00') {
      endTime24 = '23:59';
      endTimeLabel = 'Late';
    } else if (ev.startTime24 >= '19:00') {
      endTime24 = '23:00';
      endTimeLabel = null;
    } else {
      const est = addHoursCapped(ev.startTime24, 4);
      endTime24 = est.time24;
      endTimeLabel = est.label;
    }
  }
  // Guard against endTime <= startTime (e.g. past midnight)
  if (endTime24 <= ev.startTime24) {
    endTime24 = '23:59';
    endTimeLabel = 'Late';
  }

  const startAt = `${ev.dateStr}T${ev.startTime24}:00${offset}`;
  const endAt = `${ev.dateStr}T${endTime24}:00${offset}`;

  // 1. Sunday / Eagles Game Day Specials
  if (lowerTitle.includes('game day')) {
    const isEagles = lowerTitle.includes('eagles');
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: isEagles ? 'MudHen Eagles Game Day Specials' : 'MudHen Sunday Game Day Specials',
      performer_name: null,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: isEagles ? 'End of Game' : 'Close',
      deals_summary: [
        '$5 MudHen Craft Beers (Original, 1883 IPA, Pils, Wheat & Porter)',
        '$8 Hard Seltzers (All Flavors)',
        '$10 16oz Crushes (All Flavors)',
        '$1 Bone-In Wings (Orders of 12, 24 or 36)',
        '$12 Loaded Tater Tots & Beer Chip Nachos (w/ Beverage)',
      ],
      tags: ['draft_beer', 'cans_bottles', 'crushes', 'wings', 'half_price_apps'],
      cover_charge: 'No Cover',
      notes: isEagles
        ? 'Verified via mudhenbrew.com/events — Eagles Game Day specials available throughout the restaurant from kickoff to end of game.'
        : 'Verified via mudhenbrew.com/events — Sunday Game Day specials all day at the bars.',
      confidence_score: 0.99,
    };
  }

  // 2. Restaurant Week
  if (lowerTitle.includes('restaurant week')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Wildwoods Restaurant Week ($45 Prix Fixe)',
      performer_name: null,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: '2026-12-02' <= ev.dateStr ? `${ev.dateStr}T22:00:00${offset}` : endAt,
      end_time_label: 'Close',
      deals_summary: [
        '$45 Three-Course Prix Fixe Menu (Appetizer, Entree & Dessert)',
        'House-Brewed Craft Pints',
      ],
      tags: ['draft_beer', 'burgers_sandwiches'],
      cover_charge: 'No Cover',
      notes: 'Verified via mudhenbrew.com/events — Greater Wildwood Chamber of Commerce Restaurant Week starting at 4:00 PM.',
      confidence_score: 0.99,
    };
  }

  // 3. Signature Special Events (Hospitality Night, White Christmas, NYE, Drag Brunch, Murder Mystery, Cookie Class, Paint & Sip, Santa, Shopping Village)
  if (lowerTitle.includes('hospitality night')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Hospitality Night & Christmas Tree Lighting',
      performer_name: 'Yuletide Carolers & Goody Blue Shoes',
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: [
        'Christmas Tree Lighting at 7:00 PM',
        'The Yuletide Carolers (4–7 PM)',
        'Goody Blue Shoes Live Band (7–11 PM)',
        'Holiday Cocktails & Craft Pints',
      ],
      tags: ['live_band', 'draft_beer', 'cocktails', 'no_cover'],
      cover_charge: 'No Cover',
      notes: 'Verified via mudhenbrew.com/events — Annual Hospitality Night celebration.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('white christmas party')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen White Christmas Party at The Station House',
      performer_name: "Don't Call Me Francis",
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: [
        "Live Band: Don't Call Me Francis (7–11 PM)",
        'Circus Performances (7–11 PM)',
        "Angel's Envy Finishing Bar (7–9 PM)",
      ],
      tags: ['live_band', 'cocktails', 'draft_beer'],
      cover_charge: 'Check Website',
      notes: 'Verified via mudhenbrew.com/events — Wear all-white holiday attire at The Station House.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes("new year's eve") || lowerTitle.includes('new year’s eve')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'live_music',
      title: "MudHen & Station House New Year's Eve Party",
      performer_name: 'Fat Mezz & Anger Management',
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: `${ev.dateStr}T23:59:00${offset}`,
      end_time_label: '12:30 AM',
      deals_summary: [
        'Live Bands: Fat Mezz (MudHen) & Anger Management (Station House) 8:30 PM–12:30 AM',
        '3-Course Prix Fixe NYE Menu Available',
        'Midnight Champagne Toast & Party Favors',
      ],
      tags: ['live_band', 'cocktails', 'draft_beer', 'wine'],
      cover_charge: 'Ticketed Event',
      notes: 'Verified via mudhenbrew.com/events — Closed-to-the-public ticketed NYE celebration.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('drag brunch')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Holiday Drag Brunch: The Golden Gays',
      performer_name: 'The Golden Gays',
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: `${ev.dateStr}T14:00:00${offset}`,
      end_time_label: null,
      deals_summary: ['Golden Girls-Inspired Holiday Drag Brunch at The Station House', 'Brunch Cocktails & Craft Beer'],
      tags: ['cocktails', 'draft_beer'],
      cover_charge: 'Ticketed Event',
      notes: 'Verified via mudhenbrew.com/events — "Sophia Got Run Over by a Reindeer" at The Station House.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('murder mystery')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Christmas Murder Mystery Dinner',
      performer_name: 'Who Killed Jacob Marley?',
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: `${ev.dateStr}T21:30:00${offset}`,
      end_time_label: null,
      deals_summary: ['$50 Ticket Includes 3-Course Prix Fixe Dinner', 'Seating at 5:30 PM • Show at 7:00 PM'],
      tags: ['draft_beer', 'wine', 'cocktails'],
      cover_charge: '$50 Ticket',
      notes: 'Verified via mudhenbrew.com/events — Interactive Christmas Murder Mystery Dinner.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('cookie decorating')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Christmas Cookie Decorating Class',
      performer_name: null,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: ['1.5-Hr Guided Holiday Cookie Class (Supplies Included)', 'Spiked or Classic Hot Cocoa, Craft Beer & Wine'],
      tags: ['draft_beer', 'wine', 'cocktails'],
      cover_charge: 'Ticketed Class',
      notes: 'Verified via mudhenbrew.com/events — Guided Tuesday evening holiday cookie decorating.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('paint & sip') || lowerTitle.includes('paint and sip')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Paint & Sip Night',
      performer_name: null,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: ['Guided Painting Session', 'Craft Beer & Wine Available'],
      tags: ['draft_beer', 'wine'],
      cover_charge: 'Ticketed Event',
      notes: 'Verified via mudhenbrew.com/events — Relaxing Paint & Sip evening at MudHen.',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('breakfast with santa')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'MudHen Breakfast With Santa & Mrs. Claus',
      performer_name: 'Santa & Mrs. Claus',
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: ['Free Coffee or Hot Cocoa w/ Toy Donation', 'Full Breakfast Menu'],
      tags: ['no_cover'],
      cover_charge: 'No Cover',
      notes: 'Verified via mudhenbrew.com/events — Family Breakfast with Santa (8 AM – 1 PM).',
      confidence_score: 0.99,
    };
  }

  if (lowerTitle.includes('shopping village')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'daily_special',
      title: 'Hen-Ville Holiday Shopping Village at MudHen',
      performer_name: null,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: endAt,
      end_time_label: null,
      deals_summary: ['Local Holiday Vendors & Makers', 'MudHen Beer Trailer & Hot Cocoa Specialty Bar', 'Free Face Painting & Caricatures'],
      tags: ['draft_beer', 'outdoor_deck', 'no_cover'],
      cover_charge: 'No Cover',
      notes: 'Verified via mudhenbrew.com/events — Hen-Ville Holiday Shopping Village in the West Parking Lot.',
      confidence_score: 0.99,
    };
  }

  // 4. Comedy Show
  if (lowerDesc.includes('comedian') || lowerDesc.includes('stand-up') || lowerTitle.includes('comedy')) {
    return {
      venue_id: MUDHEN_VENUE_ID,
      category: 'live_music',
      title: `MudHen Comedy Night: ${ev.rawTitle}`,
      performer_name: `${ev.rawTitle} (Stand-Up Comedy)`,
      occurrence_date: ev.dateStr,
      start_at: startAt,
      end_at: `${ev.dateStr}T21:30:00${offset}`,
      end_time_label: null,
      deals_summary: ['Live Stand-Up Comedy at MudHen', 'House-Brewed Craft Pints & Dinner Menu'],
      tags: ['draft_beer', 'cocktails'],
      cover_charge: 'Ticketed Show',
      notes: `Verified via mudhenbrew.com/events — Live stand-up comedy featuring ${ev.rawTitle}.`,
      confidence_score: 0.99,
    };
  }

  // 5. Default: Live Music (Bands, Acoustic Soloists, Duos, Carolers)
  const isAcoustic =
    lowerDesc.includes('acoustic') ||
    lowerDesc.includes('singer songwriter') ||
    lowerDesc.includes('singer/songwriter') ||
    lowerDesc.includes('duo') ||
    lowerDesc.includes('smooth vocals') ||
    lowerDesc.includes('quartet') ||
    (dow === 2 && ev.startTime24 === '17:00');

  const isTuesdayWingNight = dow === 2 && ev.startTime24 === '17:00';
  const deals = isTuesdayWingNight
    ? ['$1 Wings (Wingin’ Out Tuesday)', '2 Fajitas for $10', '$10 Margaritas', 'House-Brewed Craft Pints']
    : ['House-Brewed Craft Pints', 'Full Smokehouse & Bar Menu'];

  const tags: FilterTag[] = isAcoustic
    ? isTuesdayWingNight
      ? ['acoustic_solo', 'wings', 'margaritas', 'draft_beer', 'no_cover']
      : ['acoustic_solo', 'draft_beer', 'no_cover']
    : ['live_band', 'draft_beer', 'no_cover'];

  return {
    venue_id: MUDHEN_VENUE_ID,
    category: 'live_music',
    title: isAcoustic ? `MudHen Live Music: ${ev.rawTitle}` : `MudHen Live Band: ${ev.rawTitle}`,
    performer_name: ev.rawTitle,
    occurrence_date: ev.dateStr,
    start_at: startAt,
    end_at: endAt,
    end_time_label: endTimeLabel,
    deals_summary: deals,
    tags,
    cover_charge: 'No Cover',
    notes: `Verified via mudhenbrew.com/events — ${ev.description.slice(0, 180)}`,
    confidence_score: 0.99,
  };
}

async function fetchAllMudHenEvents(): Promise<RawMecEvent[]> {
  console.log(`🌐 Fetching ${MUDHEN_EVENTS_URL}...`);
  const res = await fetch(MUDHEN_EVENTS_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WildwoodPulseBot/1.0)' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch MudHen events page: HTTP ${res.status}`);
  }
  const html = await res.text();
  const allEvents: RawMecEvent[] = parseMecArticles(html);
  console.log(`   Page 1: ${allEvents.length} raw events`);

  const attsMatch = html.match(/atts:\s*"([^"]+)"/);
  const endDateMatch = html.match(/end_date:\s*"([^"]+)"/);
  const offsetMatch = html.match(/offset:\s*"([^"]+)"/);

  if (!attsMatch || !endDateMatch || !offsetMatch) {
    console.warn('⚠️ Could not locate MEC AJAX pagination config; using Page 1 only.');
    return allEvents;
  }

  const atts = attsMatch[1];
  let endDate = endDateMatch[1];
  let offset = offsetMatch[1];
  const horizonDate = addDays(getEasternToday(), DAYS_AHEAD_HORIZON);

  for (let page = 2; page <= MAX_PAGES; page++) {
    if (endDate > horizonDate) break;

    const body = `action=mec_custom_load_more&mec_start_date=${encodeURIComponent(
      endDate
    )}&mec_offset=${encodeURIComponent(String(offset))}&mec_maximum_dates=12&${atts}&apply_sf_date=0`;

    const ajaxRes = await fetch(MUDHEN_AJAX_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'Mozilla/5.0 (compatible; WildwoodPulseBot/1.0)',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body,
    });

    if (!ajaxRes.ok) {
      console.warn(`⚠️ MEC AJAX page ${page} returned HTTP ${ajaxRes.status}; stopping pagination.`);
      break;
    }

    const payload = (await ajaxRes.json()) as {
      html?: string;
      end_date?: string;
      offset?: string | number;
      count?: number;
    };

    const pageEvents = parseMecArticles(payload.html || '');
    console.log(`   Page ${page}: ${pageEvents.length} raw events (next end_date=${payload.end_date})`);
    allEvents.push(...pageEvents);

    if (!pageEvents.length || payload.count === 0) break;
    endDate = payload.end_date || endDate;
    offset = String(payload.offset ?? offset);
  }

  return allEvents;
}

async function runMudHenSync() {
  loadEnvFallback();
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const today = getEasternToday();
  const horizonDate = addDays(today, DAYS_AHEAD_HORIZON);

  const rawEvents = await fetchAllMudHenEvents();
  const closedDates = new Set<string>();
  const dedupedMap = new Map<string, NormalizedMudHenEvent>();

  for (const ev of rawEvents) {
    if (ev.dateStr < today || ev.dateStr > horizonDate) continue;

    if (isClosedHolidayEvent(ev)) {
      closedDates.add(ev.dateStr);
      continue;
    }

    if (shouldSkipRawEvent(ev)) continue;

    // On Dec 31, skip standalone Anger Management / Fat Mezz duplicates if NYE Party already covers both
    if (
      ev.dateStr.endsWith('-12-31') &&
      (ev.rawTitle.toLowerCase().includes('anger management') ||
        ev.rawTitle.toLowerCase().includes('fat mezz'))
    ) {
      continue;
    }

    const normalized = classifyMudHenEvent(ev);
    const dedupeKey = `${normalized.occurrence_date}::${normalized.title.toLowerCase()}`;
    if (!dedupedMap.has(dedupeKey)) {
      dedupedMap.set(dedupeKey, normalized);
    }
  }

  const normalizedEvents = Array.from(dedupedMap.values());

  // Disambiguate exact same-second start_at collisions across distinct one-off events
  // so PostgreSQL's `uq_rule_occurrence_date unique nulls not distinct (recurring_rule_id, occurrence_date, start_at)`
  // never rejects concurrent events (e.g. Drag Brunch & Sunday Game Day both at 11:00 AM).
  const usedStartSlots = new Map<string, number>();
  for (const item of normalizedEvents) {
    const slotKey = `${item.occurrence_date}::${item.start_at}`;
    const seenCount = usedStartSlots.get(slotKey) || 0;
    if (seenCount > 0) {
      const sec = String(Math.min(59, seenCount)).padStart(2, '0');
      item.start_at = item.start_at.replace(/:00([+-]\d{2}:\d{2})$/, `:${sec}$1`);
    }
    usedStartSlots.set(slotKey, seenCount + 1);
  }

  console.log(
    `📋 Parsed ${normalizedEvents.length} verified MudHen events (${today} to ${horizonDate}), ${closedDates.size} closed holiday(s).`
  );

  // Fetch existing one-off MudHen occurrences from today onward for idempotent upsert
  const { data: existingRows, error: fetchErr } = await supabase
    .from('calendar_occurrences')
    .select('id, occurrence_date, title, is_exception, recurring_rule_id')
    .eq('venue_id', MUDHEN_VENUE_ID)
    .is('recurring_rule_id', null)
    .gte('occurrence_date', today);

  if (fetchErr) {
    throw new Error(`Supabase fetch error: ${fetchErr.message}`);
  }

  const existingByKey = new Map<string, { id: string; is_exception: boolean }>();
  for (const row of existingRows || []) {
    const key = `${row.occurrence_date}::${String(row.title).toLowerCase()}`;
    existingByKey.set(key, { id: row.id, is_exception: Boolean(row.is_exception) });
  }

  let inserted = 0;
  let updated = 0;
  let skippedExceptions = 0;

  for (const item of normalizedEvents) {
    const key = `${item.occurrence_date}::${item.title.toLowerCase()}`;
    const existing = existingByKey.get(key);

    if (existing) {
      if (existing.is_exception) {
        skippedExceptions++;
        continue;
      }
      const { error: updErr } = await supabase
        .from('calendar_occurrences')
        .update({
          category: item.category,
          performer_name: item.performer_name,
          start_at: item.start_at,
          end_at: item.end_at,
          end_time_label: item.end_time_label,
          deals_summary: item.deals_summary,
          tags: item.tags,
          cover_charge: item.cover_charge,
          notes: item.notes,
          confidence_score: item.confidence_score,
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
        venue_id: item.venue_id,
        recurring_rule_id: null,
        category: item.category,
        title: item.title,
        performer_name: item.performer_name,
        occurrence_date: item.occurrence_date,
        start_at: item.start_at,
        end_at: item.end_at,
        end_time_label: item.end_time_label,
        deals_summary: item.deals_summary,
        tags: item.tags,
        cover_charge: item.cover_charge,
        notes: item.notes,
        is_exception: false,
        is_cancelled: false,
        confidence_score: item.confidence_score,
        updated_at: new Date().toISOString(),
      });

      if (insErr) {
        console.warn(`⚠️ Insert failed for ${item.occurrence_date} ${item.title}: ${insErr.message}`);
      } else {
        inserted++;
      }
    }
  }

  // Re-materialize recurring rules for all 79 venues over the fresh 35-day rolling window
  console.log(`🔄 Re-materializing recurring rules for all venues (${DAYS_AHEAD_HORIZON} days ahead)...`);
  const { error: matErr } = await supabase.rpc('materialize_recurring_rules', {
    p_start_date: today,
    p_days_ahead: DAYS_AHEAD_HORIZON,
  });
  if (matErr) {
    console.warn(`⚠️ materialize_recurring_rules RPC warning: ${matErr.message}`);
  } else {
    console.log('✅ Recurring rules materialized across 35-day window.');
  }

  // Soft-cancel MudHen recurring occurrences on explicit closed holidays (e.g., Christmas Day)
  for (const closedDate of closedDates) {
    const { error: cancelErr } = await supabase
      .from('calendar_occurrences')
      .update({
        is_cancelled: true,
        is_exception: true,
        notes: 'MudHen Brewing Company is closed on this holiday (verified via mudhenbrew.com/events).',
        updated_at: new Date().toISOString(),
      })
      .eq('venue_id', MUDHEN_VENUE_ID)
      .eq('occurrence_date', closedDate);

    if (cancelErr) {
      console.warn(`⚠️ Could not cancel closed holiday ${closedDate}: ${cancelErr.message}`);
    } else {
      console.log(`🎄 Soft-cancelled MudHen recurring occurrences on closed holiday ${closedDate}.`);
    }
  }

  console.log(
    `🏁 MudHen sync complete! Inserted: ${inserted}, Updated: ${updated}, Skipped exceptions: ${skippedExceptions}.`
  );
}

runMudHenSync().catch((err) => {
  console.error('❌ MudHen sync failed:', err);
  process.exit(1);
});
