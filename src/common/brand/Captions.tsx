import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { BRAND, FONTS, SAFE_ZONES } from '../theme';
import type { TimedWord, VideoFormat } from '../../types/episode';

interface CaptionsProps {
  words: TimedWord[];
  format: VideoFormat;
  chunkSize?: number;
}

interface CaptionChunk {
  words: TimedWord[];
  startSec: number;
  endSec: number;
}

export const Captions: React.FC<CaptionsProps> = ({
  words,
  format,
  chunkSize = 4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const chunks = useMemo<CaptionChunk[]>(() => {
    // Belt-and-suspenders filter so bracketed ElevenLabs audio tags never render as captions
    const visibleWords = words.filter((w) => !/^\[.*\]$/.test(w.word.trim()));
    const out: CaptionChunk[] = [];
    for (let i = 0; i < visibleWords.length; i += chunkSize) {
      const slice = visibleWords.slice(i, i + chunkSize);
      if (slice.length === 0) continue;
      out.push({
        words: slice,
        startSec: slice[0].startSec,
        endSec: slice[slice.length - 1].endSec + 0.14,
      });
    }
    return out;
  }, [words, chunkSize]);

  const active = chunks.find((c) => t >= c.startSec && t <= c.endSec);
  if (!active) return null;

  const isShort = format === 'short';

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        ...(isShort
          ? { top: `${SAFE_ZONES.short.captionTopPct}%` }
          : { bottom: `${SAFE_ZONES.long.captionBottomPct}%` }),
        display: 'flex',
        justifyContent: 'center',
        padding: '0 48px',
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      <div
        style={{
          background: BRAND.captionBg,
          border: `1.5px solid ${BRAND.captionBorder}`,
          borderRadius: 22,
          padding: isShort ? '16px 32px' : '14px 36px',
          maxWidth: isShort ? '88%' : '76%',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
          backdropFilter: 'blur(6px)',
        }}
      >
        <span
          style={{
            fontFamily: FONTS.body,
            fontWeight: 800,
            fontSize: isShort ? 44 : 38,
            lineHeight: 1.32,
            letterSpacing: 0.2,
          }}
        >
          {active.words.map((w, idx) => {
            const isSpeakingWord = t >= w.startSec && t <= w.endSec + 0.08;
            const emphasize = Boolean(w.highlight) || isSpeakingWord;
            return (
              <span
                key={`${w.word}-${idx}`}
                style={{
                  color: emphasize ? BRAND.goldLight : BRAND.cream,
                  marginRight: idx < active.words.length - 1 ? 12 : 0,
                  display: 'inline-block',
                  transform: isSpeakingWord ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                {w.word}
              </span>
            );
          })}
        </span>
      </div>
    </div>
  );
};
