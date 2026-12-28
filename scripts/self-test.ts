import assert from 'node:assert/strict';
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

  // Devanagari-only check catches Latin words
  assert.deepEqual(findLatinLetters('लाइक कमेंट और फ़ॉलो करें।'), []);
  assert.deepEqual(findLatinLetters('अब like और follow करें'), ['like', 'follow']);

  // Character alignment -> word timestamps offset by block start time
  const words = alignmentToWords(
    {
      characters: ['क', '्', 'य', 'ा', ' ', 'त', 'ी', 'न'],
      character_start_times_seconds: [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.35, 0.4],
      character_end_times_seconds: [0.05, 0.1, 0.15, 0.2, 0.25, 0.35, 0.4, 0.5],
    },
    'narrator',
    2.0,
    new Set(['तीन']),
  );
  assert.equal(words.length, 2);
  assert.equal(words[0].word, 'क्या');
  assert.equal(words[0].startSec, 2);
  assert.equal(words[1].word, 'तीन');
  assert.equal(words[1].highlight, true);

  // Timestamp & slug helper
  assert.match(formatTimestampFolder(new Date('2026-12-28T22:45:00')), /^\d{8}-\d{4}$/);
  assert.equal(slugify('Khatu Shyam Story!'), 'khatu-shyam-story');

  console.log('ALL STUDIO SELF-TESTS PASSED.');
}

run();
