#!/usr/bin/env node
import { loadTags, normalize, feedUrl, openBrowser, parseFeedArgs } from '../lib/console.mjs';
try {
  const input = process.argv.slice(2);
  if (input.includes('--help')) {
    console.log('betterconsole jav tags <検索語>\nbetterconsole jav feed [--and 名前またはUUID] [--or ...] [--not ...] [--print-url]');
    process.exit(0);
  }
  const [service, command, ...args] = input;
  if (service !== 'jav' || !['tags', 'feed'].includes(command)) throw new Error('使い方: betterconsole jav tags <検索語> | betterconsole jav feed [--and 名前またはUUID] [--or ...] [--not ...] [--print-url]');
  if (command === 'tags') {
    if (!args.length || !normalize(args.join(' '))) throw new Error('検索語を指定してください。');
    if (args.some(arg => arg.startsWith('--'))) throw new Error('tags は検索語のみ指定できます。');
    const query = normalize(args.join(' '));
    const matches = (await loadTags()).filter(t => normalize(t.name).includes(query));
    for (const tag of matches) console.log(tag.id + '\t' + tag.name);
    console.error(matches.length + '件');
  } else {
    const parsed = parseFeedArgs(args);
    const tags = parsed.needsNames ? await loadTags() : [];
    const url = feedUrl(parsed, tags);
    console.log(url);
    if (!parsed.printUrl) await openBrowser(url);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
