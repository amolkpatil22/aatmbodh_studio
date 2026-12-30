import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EpisodeScriptSchema } from '../src/types/episode';
import {
  alignmentToWords,
  buildSpeakerBlocks,
  getTtsCacheAudioRelativePath,
  resolveAndVerifyTtsBlockAudio,
  validateEpisodeTtsAudio,
} from './lib/blocks';
import { findLatinLetters, formatTimestampFolder, sha256, slugify } from './lib/utils';
import { loadVoicesConfig, resolveSpeakerVoice } from './lib/voices';

function run() {
  const voices = loadVoicesConfig();
  assert.equal(voices.modelId, 'eleven_v4_turbo', 'Default model must be eleven_v4_turbo');

  // Guard: empty female_older voiceId must throw clearly
  assert.throws(
    () => resolveSpeakerVoice(voices, 'female_older'),
    /empty voiceId/i,
    'female_older with empty voiceId should throw',
  );

  // Contiguous speaker block merger: pure narrator short -> 1 single block
  const pureNarrator = buildSpeakerBlocks(
    [
      { id: '1', speaker: 'narrator', text: 'पहली पंक्ति।', pauseAfterMs: 120 },
      { id: '2', speaker: 'narrator', text: 'दूसरी पंक्ति।', pauseAfterMs: 120 },
      { id: '3', speaker: 'narrator', text: 'तीसरी पंक्ति।', pauseAfterMs: 0 },
    ],
    voices,
    'eleven_v4_turbo',
    'short',
  );
  assert.equal(pureNarrator.length, 1, 'Pure narrator short should collapse into 1 block');
  assert.equal(pureNarrator[0].lineIds.length, 3);

  // Multi-character script merges adjacent identical speakers only
  const multi = buildSpeakerBlocks(
    [
      { id: '1', speaker: 'narrator', text: 'एक दिन', pauseAfterMs: 100 },
      { id: '2', speaker: 'narrator', text: 'कुरुक्षेत्र में', pauseAfterMs: 120 },
      { id: '3', speaker: 'krishna', text: 'रुको।', pauseAfterMs: 150 },
      { id: '4', speaker: 'narrator', text: 'तभी', pauseAfterMs: 100 },
      { id: '5', speaker: 'male_young', text: 'मैं तैयार हूँ।', pauseAfterMs: 0 },
    ],
    voices,
    'eleven_v4_turbo',
    'short',
  );
  assert.equal(multi.length, 4, 'Multi-character should split only on speaker transitions');
  assert.deepEqual(
    multi.map((b) => b.speaker),
    ['narrator', 'krishna', 'narrator', 'male_young'],
  );

  // Devanagari-only check catches Latin words OUTSIDE [audio tags], allows ElevenLabs v4 Turbo [tags]
  assert.deepEqual(findLatinLetters('लाइक कमेंट और फ़ॉलो करें।'), []);
  assert.deepEqual(findLatinLetters('[whispers] क्या तुम [hushed tone] सच सुनने को तैयार हो?'), []);
  assert.deepEqual(findLatinLetters('[softly] अब like और follow करें'), ['like', 'follow']);

  // Character alignment -> word timestamps offset by block start time, stripping inline [audio tags]
  const taggedChars = Array.from('[hushed tone] क्या तीन');
  const words = alignmentToWords(
    {
      characters: taggedChars,
      character_start_times_seconds: taggedChars.map((_, i) => i * 0.05),
      character_end_times_seconds: taggedChars.map((_, i) => (i + 1) * 0.05),
    },
    'narrator',
    2.0,
    new Set(['तीन']),
  );
  assert.equal(words.length, 2, 'Audio tag [hushed tone] must be stripped from caption words');
  assert.equal(words[0].word, 'क्या');
  assert.equal(words[1].word, 'तीन');
  assert.equal(words[1].highlight, true);

  // Timestamp & slug helper
  assert.match(formatTimestampFolder(new Date('2026-12-28T22:45:00')), /^\d{8}-\d{4}$/);
  assert.equal(slugify('Khatu Shyam Story!'), 'khatu-shyam-story');

  // Fact-check sources[] schema must reject missing/empty sources
  const baseScript = {
    episodeId: 'EP001',
    folderName: '20261229-2200_test',
    slug: 'test',
    title: 'परीक्षण',
    format: 'short' as const,
    pillar: 'story_purana' as const,
    scriptFormat: 'single_short' as const,
    hookStyle: 'paradox_question' as const,
    isLoop: false,
    visualMood: 'aatmbodh_teal_gold' as const,
    seriesId: null,
    seriesLabel: null,
    estimatedDurationSec: 55,
    thumbnailTitle: 'असली सच',
    lines: [{ id: 'l1', speaker: 'narrator', text: 'क्या यह सच है?', pauseAfterMs: 120 }],
  };
  assert.throws(() => EpisodeScriptSchema.parse({ ...baseScript, sources: [] }));
  assert.doesNotThrow(() =>
    EpisodeScriptSchema.parse({
      ...baseScript,
      sources: [
        {
          text: 'श्रीमद्भगवद्गीता',
          ref: 'अध्याय 2, श्लोक 47',
          category: 'scripture',
          verifiedNote: 'कर्मयोग का मूल सिद्धांत',
        },
      ],
    }),
  );

  // Full canonical SHA-256 caching: key order & whitespace changes keep the exact same SHA;
  // changing ElevenLabs `speed` or spoken text produces a new SHA.
  assert.match(pureNarrator[0].cacheKey, /^[a-f0-9]{64}$/, 'cacheKey must be full 64-char SHA-256');
  const reorderedVoices = {
    ...voices,
    narrator: {
      ...voices.narrator,
      settings: {
        speed: voices.narrator.settings!.speed,
        use_speaker_boost: voices.narrator.settings!.use_speaker_boost,
        style: voices.narrator.settings!.style,
        similarity_boost: voices.narrator.settings!.similarity_boost,
        stability: voices.narrator.settings!.stability,
      },
    },
  };
  const sameBlockReordered = buildSpeakerBlocks(
    [
      { id: '1', speaker: 'narrator', text: '  पहली   पंक्ति। ', pauseAfterMs: 120 },
      { id: '2', speaker: 'narrator', text: 'दूसरी पंक्ति।', pauseAfterMs: 120 },
      { id: '3', speaker: 'narrator', text: 'तीसरी पंक्ति।', pauseAfterMs: 0 },
    ],
    reorderedVoices,
    'eleven_v4_turbo',
    'short',
  );
  assert.equal(
    sameBlockReordered[0].cacheKey,
    pureNarrator[0].cacheKey,
    'Identical audio request must produce the exact same SHA-256 regardless of key order or extra whitespace',
  );
  const fasterSpeedVoices = {
    ...voices,
    narrator: {
      ...voices.narrator,
      settings: {
        ...voices.narrator.settings!,
        speed: 1.15,
      },
    },
  };
  const fasterBlock = buildSpeakerBlocks(
    [
      { id: '1', speaker: 'narrator', text: 'पहली पंक्ति।', pauseAfterMs: 120 },
      { id: '2', speaker: 'narrator', text: 'दूसरी पंक्ति।', pauseAfterMs: 120 },
      { id: '3', speaker: 'narrator', text: 'तीसरी पंक्ति।', pauseAfterMs: 0 },
    ],
    fasterSpeedVoices,
    'eleven_v4_turbo',
    'short',
  );
  assert.notEqual(
    fasterBlock[0].cacheKey,
    pureNarrator[0].cacheKey,
    'Changing ElevenLabs speed setting must produce a new SHA-256',
  );

  // Guard: anti-manual-speedup & SHA cache verification
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aatmbodh-audio-test-'));
  try {
    const tmpEp = path.join(tmpRoot, 'ep');
    const tmpCache = path.join(tmpRoot, 'cache');
    fs.mkdirSync(path.join(tmpEp, 'audio'), { recursive: true });
    fs.mkdirSync(tmpCache, { recursive: true });

    const testKey = pureNarrator[0].cacheKey;
    const testBytes = Buffer.from('fake-mp3-bytes');
    const testAudioSha = sha256(testBytes);
    const cachedFile = path.join(tmpCache, `${testKey}.mp3`);
    fs.writeFileSync(cachedFile, testBytes);

    const validBlk = {
      blockIndex: 0,
      speaker: 'narrator',
      voiceId: pureNarrator[0].voiceId,
      text: pureNarrator[0].text,
      lineIds: pureNarrator[0].lineIds,
      cacheKey: testKey,
      audioSha256: testAudioSha,
      audioFile: getTtsCacheAudioRelativePath(testKey),
      startSec: 0,
      durationSec: 1.0,
      pauseAfterMs: 0,
    };

    assert.equal(
      resolveAndVerifyTtsBlockAudio(tmpEp, validBlk, { checkDuration: false, cacheDir: tmpCache }),
      cachedFile,
    );
    assert.throws(
      () =>
        resolveAndVerifyTtsBlockAudio(
          tmpEp,
          { ...validBlk, audioFile: 'audio/fast/block_0_fast.wav' },
          { checkDuration: false, cacheDir: tmpCache },
        ),
      /shared SHA cache/i,
    );
    assert.throws(
      () =>
        resolveAndVerifyTtsBlockAudio(
          tmpEp,
          { ...validBlk, audioSha256: '0'.repeat(64) },
          { checkDuration: false, cacheDir: tmpCache },
        ),
      /Audio SHA mismatch/i,
    );

    fs.mkdirSync(path.join(tmpEp, 'audio', 'fast'), { recursive: true });
    assert.throws(
      () =>
        validateEpisodeTtsAudio(
          tmpEp,
          { totalDurationSec: 1.0, blocks: [validBlk], words: [] },
          { checkDuration: false, cacheDir: tmpCache },
        ),
      /audio\/fast/i,
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  console.log('ALL STUDIO SELF-TESTS PASSED.');
}

run();
