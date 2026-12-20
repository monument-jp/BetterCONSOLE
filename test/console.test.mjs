import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTags, feedUrl, normalize, parseFeedArgs } from '../lib/console.mjs';
const id = '4913faae-3ad7-453f-945c-9b4a340a082c';
const tags = [{ id, name: '日本語"[タグ]' }];
test('split Flight text and quoted names are decoded without execution', () => {
  const text = '1:{"ngTagOptions":' + JSON.stringify(tags) + '}';
  const html = [text.slice(0, 14), text.slice(14)].map(s => '<script>self.__next_f.push(' + JSON.stringify([1, s]) + ')</script>').join('');
  assert.deepEqual(parseTags(html), tags);
  assert.throws(() => parseTags('<html>changed</html>'));
});
test('URL groups preserve exclusions and normalize exact names', () => {
  const url = new URL(feedUrl(['--and', tags[0].name, '--not', id, '--print-url'], tags));
  assert.equal(url.searchParams.get('and'), id);
  assert.equal(url.searchParams.get('not'), id);
  assert.equal(normalize(' ＡＢＣ　日本語 '), 'abc 日本語');
  assert.throws(() => feedUrl(['--and', 'missing'], tags));
  assert.throws(() => feedUrl(['--or', tags[0].name], [...tags, ...tags]));
  assert.throws(() => feedUrl(Array(31).fill(['--and', id]).flat()));
  assert.throws(() => feedUrl(['--exec', 'bad']));
});


test('arguments are fully validated before tag lookup is needed', () => {
  for (const args of [['--and'], ['--and', 'name', '--bad'], ['--or', '   '], Array(31).fill(['--and', 'name']).flat()]) {
    assert.throws(() => parseFeedArgs(args));
  }
  assert.equal(parseFeedArgs(['--and', id]).needsNames, false);
  assert.equal(parseFeedArgs(['--and', 'name']).needsNames, true);
  assert.equal(new URL(feedUrl(['--and', id, '--and', id.toUpperCase()])).searchParams.getAll('and').length, 1);
});

test('public IDs must be strings and duplicate IDs ignore case', () => {
  const html = tags => '<script>self.__next_f.push(' + JSON.stringify([1, '1:{"ngTagOptions":' + JSON.stringify(tags) + '}']) + ')</script>';
  assert.throws(() => parseTags(html([{ id: 1, name: 'bad' }])));
  assert.throws(() => parseTags(html([tags[0], { id: id.toUpperCase(), name: 'duplicate' }])));
});
