import assert from 'node:assert/strict';
import { EpisodeScriptSchema } from '../src/types/episode';
import { alignmentToWords, buildSpeakerBlocks } from './lib/blocks';
import { findLatinLetters, formatTimestampFolder, slugify } from './lib/utils';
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

  console.log('ALL STUDIO SELF-TESTS PASSED.');
}

run();
