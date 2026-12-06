import React, { type ComponentType } from 'react';
import { AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Poppins';

const { fontFamily: poppins } = loadFont('normal', { weights: ['700', '800', '900'] });

export type Shot = { id: string; startMs: number; endMs: number };
export type SceneProps = { shot: Shot; activeSpeakerId?: string };
export type Anchors = (frame: number, shot: Shot) => Record<string, { x: number; y: number }>;
export type Word = { text: string; startMs: number; endMs: number };
export type Clip = {
  lineId: string;
  speakerId: string;
  file: string;
  startMs: number;
  endMs: number;
  words: Word[];
};
type CaptionTheme = {
  narrationText: string;
  narrationOutline: string;
  dialogueText: string;
  dialogueFill: string;
  fontFamily?: string;
};

const defaultCaptionTheme: CaptionTheme = {
  narrationText: '#ffffff',
  narrationOutline: '#171717',
  dialogueText: '#161616',
  dialogueFill: '#ffffff',
};

export function frameAt(ms: number, fps: number) {
  return Math.round(ms * fps / 1000);
}

function clipFrames(clip: Clip, fps: number) {
  const start = frameAt(clip.startMs, fps);
  return { start, end: Math.max(start + 1, frameAt(clip.endMs, fps)) };
}

type CaptionRange = { lineId: string; fromMs: number; toMs: number };
type CaptionOptions = {
  hideInShot?: Record<string, (string | CaptionRange)[]>;
  fadeOutInShot?: Record<string, { lineId: string; durationMs: number }>;
};

type WordWithTiming = {
  text: string;
  onset: number; // frame when word appears
};

function captionText(words: string[]) {
  return words.join(' ').replace(/ +(?=[,.;:!?…%»"'])/gu, '');
}

// Animation duration in frames (~150ms at 30fps = ~5 frames)
const FADE_FRAMES = 5;

function captionGroupWithTiming(
  words: WordWithTiming[], wordLimit: number, lineLimit: number,
  width: number, fontFamily: string, fontSize: number
) {
  const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (context) context.font = `750 ${fontSize}px ${fontFamily}`;
  const measure = (text: string) => context?.measureText(text).width ?? text.length * fontSize;

  let lines: { words: WordWithTiming[] }[] = [{ words: [] }];
  let count = 0;

  for (const word of words) {
    const currentLine = lines[lines.length - 1];
    const testText = captionText([...currentLine.words.map(w => w.text), word.text]);
    const needsLine = currentLine.words.length > 0 && measure(testText) > width;

    if (count === wordLimit || (needsLine && lines.length === lineLimit)) {
      // Start fresh group
      lines = [{ words: [] }];
      count = 0;
    } else if (needsLine) {
      lines.push({ words: [] });
    }

    lines[lines.length - 1].words.push(word);
    count++;
  }

  if (count === 0) return [];

  return lines.map((line) => {
    const text = captionText(line.words.map(w => w.text));
    return {
      words: line.words,
      text,
      fontSize: Math.min(fontSize, fontSize * width / Math.max(1, measure(text))),
    };
  });
}

export function Scene({ Art, anchors, shots, clips, captionTheme = defaultCaptionTheme, captionOptions = {} }: {
  Art: ComponentType<SceneProps>;
  anchors: Anchors;
  shots: Shot[];
  clips: Clip[];
  captionTheme?: CaptionTheme;
  captionOptions?: CaptionOptions;
}) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const shot = shots.findLast((entry) => frameAt(entry.startMs, fps) <= frame) ?? shots[0];
  const active = clips.find((clip) => {
    const { start, end } = clipFrames(clip, fps);
    return frame >= start && frame < end;
  });
  const fade = captionOptions.fadeOutInShot?.[shot.id];
  const shotEnd = Math.ceil(shot.endMs * fps / 1000) - 1;
  const fadeStart = fade ? frameAt(shot.endMs - fade.durationMs, fps) : shotEnd;
  const trailing = !active && fade && clips.find((clip) =>
    clip.lineId === fade.lineId && clip.startMs >= shot.startMs &&
    clip.endMs <= shot.endMs && frame >= clipFrames(clip, fps).end
  );
  const captionClip = active || trailing;
  const fadeProgress = trailing
    ? Math.max(0, Math.min(1, (frame - fadeStart) / Math.max(1, shotEnd - fadeStart)))
    : 0;
  const fontFamily = captionTheme.fontFamily ?? poppins;
  const fontSize = Math.round(width * (portrait ? 0.048 : 0.028));
  let caption: ReturnType<typeof captionGroupWithTiming> = [];
  let activeSpeakerId: string | undefined;
  let groupStartFrame = 0;

  if (captionClip) {
    const { start, end } = clipFrames(captionClip, fps);
    const hidden = captionOptions.hideInShot?.[shot.id] ?? [];
    const suppressed = hidden.includes(captionClip.lineId);
    const ranges = hidden.filter((entry): entry is CaptionRange =>
      typeof entry !== 'string' && entry.lineId === captionClip.lineId
    );
    const elapsedFrames = frame - start;
    const afterCard = Math.max(0, ...ranges
      .filter(({toMs}) => elapsedFrames >= Math.ceil(toMs * fps / 1000))
      .map(({toMs}) => toMs));
    const cardOnScreen = ranges.some(({fromMs, toMs}) =>
      elapsedFrames >= Math.ceil(fromMs * fps / 1000) && elapsedFrames < Math.ceil(toMs * fps / 1000)
    );
    const revealed: WordWithTiming[] = [];
    for (const word of captionClip.words) {
      const onset = Math.min(end - 1, start + Math.ceil(word.startMs * fps / 1000));
      if (frame < onset) break;
      if (word.startMs >= afterCard) revealed.push({ text: word.text, onset });
      const stop = Math.max(onset + 1, start + Math.ceil(word.endMs * fps / 1000));
      if (active && frame < stop) activeSpeakerId = active.speakerId;
    }
    if (!suppressed && !cardOnScreen) {
      const isDialogue = captionClip.speakerId !== 'narrator';
      const available = isDialogue ? width * 0.27 - fontSize * 1.44 - 2 : width * 0.8 - fontSize * 0.2 - 2;
      caption = captionGroupWithTiming(revealed, isDialogue ? 4 : 8, portrait ? 2 : 1,
        available, fontFamily, fontSize);
      // Track when the current group started (first word's onset)
      if (caption.length > 0 && caption[0].words.length > 0) {
        groupStartFrame = caption[0].words[0].onset;
      }
    }
  }

  const dialogue = caption.length && captionClip && captionClip.speakerId !== 'narrator' ? captionClip.speakerId : undefined;
  const anchor = dialogue ? anchors(frame, shot)[dialogue] : undefined;
  if (dialogue && (!anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y))) {
    throw new Error('Missing speaker anchor for ' + dialogue + ' at frame ' + frame);
  }
  const bubbleX = anchor ? Math.min(0.83, Math.max(0.17, anchor.x)) : 0.5;
  const bubbleY = anchor ? Math.min(0.92, Math.max(0.12, anchor.y - 0.025)) : 0.08;
  const captionWidth = Math.min(80, (Math.min(bubbleX, 1 - bubbleX) - 0.035) * 200);

  // Container fade-in when group starts
  const containerOpacity = caption.length > 0
    ? interpolate(frame, [groupStartFrame, groupStartFrame + FADE_FRAMES], [0, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' })
    : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Art shot={shot} activeSpeakerId={activeSpeakerId} />
      {clips.map((clip) => {
        const { start, end } = clipFrames(clip, fps);
        return (
          <Sequence key={clip.lineId} from={start} durationInFrames={end - start}>
            <Html5Audio src={staticFile(clip.file)} />
          </Sequence>
        );
      })}
      {caption.length > 0 && (
        <div style={{
          position: 'absolute', left: (bubbleX * 100) + '%',
          top: anchor ? '3.5%' : (bubbleY * 100) + '%',
          bottom: anchor ? ((1 - bubbleY) * 100) + '%' : undefined,
          transform: 'translateX(-50%)',
          width: captionWidth + '%',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: anchor ? 'safe flex-end' : undefined,
          opacity: containerOpacity * (1 - fadeProgress * fadeProgress * (3 - 2 * fadeProgress)),
        }}>
          <div style={{
            position: 'relative', flexShrink: 0, maxWidth: '100%',
            boxSizing: 'border-box', padding: anchor ? '0.24em 0.72em' : 0,
            borderRadius: anchor ? '999px' : undefined,
            background: anchor ? captionTheme.dialogueFill : undefined,
            color: anchor ? captionTheme.dialogueText : captionTheme.narrationText,
            WebkitTextStroke: anchor ? undefined : '0.1em ' + captionTheme.narrationOutline,
            paintOrder: 'stroke fill',
            fontFamily, fontSize, fontWeight: 750,
            textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.15,
          }}>
            {caption.map((line, lineIndex) => (
              <div key={lineIndex} style={{ fontSize: line.fontSize }}>
                {line.words.map((word, wordIndex) => {
                  // Each word fades in independently
                  const wordOpacity = interpolate(
                    frame,
                    [word.onset, word.onset + FADE_FRAMES],
                    [0, 1],
                    { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' }
                  );
                  const wordScale = interpolate(
                    frame,
                    [word.onset, word.onset + FADE_FRAMES],
                    [0.85, 1],
                    { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' }
                  );
                  // Add space before word (except first and punctuation)
                  const needsSpace = wordIndex > 0 && !word.text.match(/^[,.;:!?…%»"']/);
                  return (
                    <React.Fragment key={wordIndex}>
                      {needsSpace && <span style={{ display: 'inline', opacity: wordOpacity }}>{' '}</span>}
                      <span
                        style={{
                          opacity: wordOpacity,
                          transform: `scale(${wordScale})`,
                          display: 'inline-block',
                          transformOrigin: 'center bottom',
                        }}
                      >
                        {word.text}
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            ))}
            {anchor && (
              <>
                <span style={{
                  position: 'absolute', top: '100%', left: '46%', width: '0.22em',
                  height: '0.22em', background: captionTheme.dialogueFill, borderRadius: '50%'
                }} />
                <span style={{
                  position: 'absolute', top: 'calc(100% + 0.27em)', left: '51%', width: '0.12em',
                  height: '0.12em', background: captionTheme.dialogueFill, borderRadius: '50%'
                }} />
              </>
            )}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
