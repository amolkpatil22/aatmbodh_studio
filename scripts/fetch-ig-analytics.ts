import 'dotenv/config';
import path from 'node:path';
import { ROOT_DIR, writeJson } from './lib/utils';

interface IgMediaItem {
  id: string;
  caption?: string;
  timestamp: string;
  permalink?: string;
  media_type?: string;
  media_product_type?: string;
  like_count?: number;
  comments_count?: number;
}

interface IgInsightItem {
  name: string;
  values: Array<{ value: number }>;
}

/**
 * Fetches recent Instagram Reels metrics via the official Graph API (read-only).
 * Saves raw output to analytics/ig_reels_raw.json for the `aatmbodh-analytics` subagent.
 * Fails gracefully if creds are not configured yet.
 */
async function main() {
  const userId = process.env.IG_USER_ID?.trim();
  const token = process.env.IG_ACCESS_TOKEN?.trim();
  const version = process.env.IG_GRAPH_API_VERSION?.trim() || 'v22.0';
  // Use `graph.instagram.com` for Instagram Login tokens (no FB Page needed),
  // or `graph.facebook.com` (default) for Facebook Login / System User tokens.
  const apiHost = process.env.IG_API_HOST?.trim() || 'graph.facebook.com';

  if (!userId || !token) {
    console.log(
      'INFO: IG_USER_ID or IG_ACCESS_TOKEN not configured in .env. Skipping API fetch — using existing analytics/next_clues.json & prev_reels_analysis.md.',
    );
    return;
  }

  const mediaUrl = `https://${apiHost}/${version}/${encodeURIComponent(userId)}/media?fields=id,caption,timestamp,permalink,media_type,media_product_type,like_count,comments_count&limit=25&access_token=${encodeURIComponent(token)}`;
  const mediaRes = await fetch(mediaUrl);
  if (!mediaRes.ok) {
    throw new Error(`Instagram media fetch failed (${mediaRes.status}): ${await mediaRes.text()}`);
  }
  const mediaJson = (await mediaRes.json()) as { data?: IgMediaItem[] };
  const reels = (mediaJson.data ?? []).filter(
    (m) => m.media_product_type === 'REELS' || m.media_product_type === 'REEL' || (m.permalink ?? '').includes('/reel/'),
  );

  const enriched = [];
  for (const reel of reels) {
    const insightUrl = `https://${apiHost}/${version}/${encodeURIComponent(reel.id)}/insights?metric=views,reach,shares,saved,total_interactions,ig_reels_avg_watch_time&access_token=${encodeURIComponent(token)}`;
    const insRes = await fetch(insightUrl);
    const metrics: Record<string, number> = {};
    if (insRes.ok) {
      const insJson = (await insRes.json()) as { data?: IgInsightItem[] };
      for (const item of insJson.data ?? []) {
        metrics[item.name] = item.values?.[0]?.value ?? 0;
      }
    } else {
      console.warn(`WARN: Insights fetch failed for Reel ${reel.id} (${insRes.status}): ${await insRes.text()}`);
    }
    enriched.push({
      ...reel,
      insights: {
        views: metrics.views ?? 0,
        reach: metrics.reach ?? 0,
        shares: metrics.shares ?? 0,
        saved: metrics.saved ?? 0,
        total_interactions: metrics.total_interactions ?? 0,
        avg_watch_time_sec: Number(((metrics.ig_reels_avg_watch_time ?? 0) / 1000).toFixed(2)),
      },
    });
  }

  const outPath = path.join(ROOT_DIR, 'analytics', 'ig_reels_raw.json');
  writeJson(outPath, {
    fetchedAt: new Date().toISOString(),
    count: enriched.length,
    reels: enriched,
  });
  console.log(`Saved ${enriched.length} Reel(s) to analytics/ig_reels_raw.json`);
}

main().catch((err) => {
  console.warn(`WARN: Analytics fetch did not complete: ${err instanceof Error ? err.message : err}`);
  process.exit(0); // non-blocking fallback to existing clues
});
