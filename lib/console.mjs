import { spawn } from 'node:child_process';
export const origin = 'https://betterjav.net';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ja').replace(/\s+/gu, ' ').trim();
export function parseTags(html) {
  let flight = '';
  for (const match of html.matchAll(/self\.__next_f\.push\((\[[^\n]*?\])\)<\/script>/g)) {
    const chunk = JSON.parse(match[1]);
    if (chunk[0] === 1 && typeof chunk[1] === 'string') flight += chunk[1];
  }
  const marker = '"ngTagOptions":';
  const offset = flight.indexOf(marker);
  if (offset < 0) throw new Error('公開タグ一覧の形式が変更されています。UUID指定は利用できます。');
  const start = offset + marker.length;
  let quoted = false;
  let escaped = false;
  let depth = 0;
  let end = -1;
  for (let i = start; i < flight.length; i++) {
    const c = flight[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') quoted = false;
    }
    else if (c === '"') quoted = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  if (end < 0) throw new Error('公開タグ一覧を読み取れません。');
  const tags = JSON.parse(flight.slice(start, end));
  if (!Array.isArray(tags) || !tags.length || tags.length > 10000 || tags.some(t => !t || typeof t.id !== 'string' || !uuid.test(t.id) || typeof t.name !== 'string' || !t.name.trim() || t.name.length > 500)) throw new Error('公開タグ一覧が不正です。');
  if (new Set(tags.map(t => t.id.toLowerCase())).size !== tags.length) throw new Error('公開タグIDが重複しています。');
  return tags;
}
export async function loadTags() {
  const response = await fetch(origin + '/feed', { redirect: 'error', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'BetterCONSOLE/0.1' } });
  if (!response.ok) throw new Error('タグ一覧取得失敗: HTTP ' + response.status);
  const reader = response.body.getReader();
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4 * 1024 * 1024) throw new Error('タグ一覧の応答が大きすぎます。');
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  return parseTags(Buffer.concat(chunks).toString('utf8'));
}
export function parseFeedArgs(args) {
  const filters = [];
  let printUrl = false;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === '--print-url') {
      printUrl = true;
      continue;
    }
    if (!['--and', '--or', '--not'].includes(flag)) {
      throw new Error('不明なフラグ: ' + flag);
    }
    const value = args[++i];
    if (!value || value.startsWith('--') || !normalize(value)) {
      throw new Error(flag + ' の値を指定してください。');
    }
    filters.push({ group: flag.slice(2), value });
    if (filters.length > 30) {
      throw new Error('タグは合計30件までです。');
    }
  }
  return { filters, printUrl, needsNames: filters.some(({ value }) => !uuid.test(value)) };
}

export function feedUrl(args, tags = []) {
  const parsed = Array.isArray(args) ? parseFeedArgs(args) : args;
  const url = new URL('/feed', origin);
  for (const { group, value } of parsed.filters) {
    let id = value.toLowerCase();
    if (!uuid.test(value)) {
      const matches = tags.filter(tag => normalize(tag.name) === normalize(value));
      if (matches.length !== 1) {
        throw new Error(matches.length
          ? '名前が曖昧です。UUIDを指定してください: ' + matches.map(tag => tag.id).join(', ')
          : 'タグが見つかりません: ' + value);
      }
      id = matches[0].id.toLowerCase();
    }
    if (!url.searchParams.getAll(group).includes(id)) {
      url.searchParams.append(group, id);
    }
  }
  return url.href;
}

export function openBrowser(url, platform = process.platform) {
  const command = platform === 'darwin' ? 'open' : platform === 'win32' ? 'rundll32.exe' : 'xdg-open';
  const args = platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url];
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: false, stdio: 'ignore' });
    child.on('error', reject);
    child.on('exit', code => {
      if (code === 0) resolve();
      else reject(new Error('ブラウザ起動失敗。--print-url を利用してください。'));
    });
  });
}
