// Highlighted letters stay whole. In dark mode they are dark on yellow: whatever sticks out of the yellow is dark on
// black, and lost (Vianney, 27/12/2026: the top of the "d" was gone). A capture shows it, an address or a size does not,
// so the screen is photographed twice, with the highlighted letters in magenta, then without them. What differs is the
// letters; the second photo tells what is behind each of their dots.
import { inflateSync } from 'node:zlib';

const LETTERS = [255, 0, 255];
const READABLE = 3; // contrast under which a dot of a letter is lost: 14 on the yellow, 1 on the black
const LOST_DOTS = 3; // per word: the slanted corner of the stroke may graze the edge of a letter, a cut letter loses dozens

/** The dots of a capture: 8 bits per colour, never interlaced, which is what Chrome writes. */
export function readPng(file) {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const channels = { 2: 3, 6: 4 }[file[25]];
  if (file[24] !== 8 || !channels || file[28] !== 0) throw new Error('unexpected kind of capture');
  const parts = [];
  for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) {
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(parts));
  const line = width * channels;
  const dots = new Uint8Array(line * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (line + 1)];
    const from = y * (line + 1) + 1;
    const to = y * line;
    for (let i = 0; i < line; i += 1) {
      const left = i >= channels ? dots[to + i - channels] : 0;
      const up = y ? dots[to + i - line] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const corner = y && i >= channels ? dots[to + i - line - channels] : 0;
        const a = Math.abs(up - corner);
        const b = Math.abs(left - corner);
        const c = Math.abs(left + up - 2 * corner);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      dots[to + i] = raw[from + i] + guess;
    }
  }
  return { width, height, channels, dots };
}

const linear = Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const light = (r, g, b) => 0.2126 * linear[r] + 0.7152 * linear[g] + 0.0722 * linear[b];

/** The dots of the letters, [x, y, lost] each: lost when `ink` cannot be seen on what is behind. */
export function letterDots(withLetters, without, ink) {
  if (withLetters.width !== without.width || withLetters.height !== without.height) throw new Error('the screen moved between the two photos');
  const inkLight = light(...ink);
  const letters = [];
  const { width, height, channels } = without;
  for (let dot = 0; dot < width * height; dot += 1) {
    const at = dot * channels;
    if (withLetters.dots[at] === without.dots[at] && withLetters.dots[at + 1] === without.dots[at + 1] && withLetters.dots[at + 2] === without.dots[at + 2]) continue;
    const behind = [without.dots[at], without.dots[at + 1], without.dots[at + 2]];
    // The colour furthest from the magenta says how much of the dot the letter covers.
    let c = 0;
    for (let i = 1; i < 3; i += 1) if (Math.abs(LETTERS[i] - behind[i]) > Math.abs(LETTERS[c] - behind[c])) c = i;
    const covered = (withLetters.dots[at + c] - behind[c]) / (LETTERS[c] - behind[c]);
    if (covered < 0.5) continue;
    const behindLight = light(...behind);
    const contrast = (Math.max(behindLight, inkLight) + 0.05) / (Math.min(behindLight, inkLight) + 0.05);
    letters.push([dot % width, Math.floor(dot / width), contrast < READABLE]);
  }
  return letters;
}

/** Runs in the page: marks every text written in the dark ink of the highlighter, and says where it is. */
function findHighlighted(fullPage) {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = 'var(--fluo-ink, transparent)';
  const ink = getComputedStyle(probe).color;
  probe.remove();
  const texts = [];
  // A photo of the whole page starts at its top, the other one where the page is scrolled to.
  const [dx, dy] = fullPage ? [scrollX, scrollY] : [0, 0];
  if (ink === 'rgba(0, 0, 0, 0)') return { ink: [], texts }; // a page without this ink
  for (const element of document.body.querySelectorAll('*')) {
    const text = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
    if (!text.length || getComputedStyle(element).color !== ink || !element.checkVisibility({ visibilityProperty: true })) continue;
    element.dataset.verifyLetters = '';
    const range = document.createRange();
    range.selectNodeContents(element);
    const size = parseFloat(getComputedStyle(element).fontSize);
    texts.push({
      text: element.textContent.trim().replace(/\s+/g, ' '),
      boxes: [...range.getClientRects()].map((box) => ({ left: box.left + dx - size / 4, right: box.right + dx + size / 4, top: box.top + dy - size / 4, bottom: box.bottom + dy + size / 4 })),
    });
  }
  return { ink: ink.match(/\d+/g).slice(0, 3).map(Number), texts };
}

/** What is wrong with the highlighted letters of the screen shown, and how many highlighted texts the photo shows: one under an
 * open card is not counted. */
export async function checkLetters(page, { fullPage, scale }) {
  const { ink, texts } = await page.evaluate(findHighlighted, fullPage);
  if (!texts.length) return { problems: [], looked: 0 };
  const photo = async (color) => {
    const style = `[data-verify-letters] { color: ${color} !important; transition: none !important; }`;
    return readPng(await page.screenshot({ fullPage, style, animations: 'disabled' }));
  };
  const withLetters = await photo(`rgb(${LETTERS})`);
  const without = await photo('transparent');
  await page.evaluate(() => document.querySelectorAll('[data-verify-letters]').forEach((element) => delete element.dataset.verifyLetters));

  const seen = new Map(); // text -> its lost dots
  for (const [x, y, lost] of letterDots(withLetters, without, ink)) {
    const [left, top] = [x / scale, y / scale];
    const at = texts.findIndex(({ boxes }) => boxes.some((box) => left >= box.left && left <= box.right && top >= box.top && top <= box.bottom));
    seen.set(at, (seen.get(at) ?? 0) + Number(lost));
  }
  const looked = [...seen.keys()].filter((at) => at >= 0).length;
  const words = [...seen].filter(([, dots]) => dots > LOST_DOTS).sort((a, b) => b[1] - a[1]);
  if (!words.length) return { problems: [], looked };
  const shown = words.slice(0, 3).map(([at]) => `"${texts[at]?.text.slice(0, 40) ?? 'a text of the page'}"`).join(', ');
  return { problems: [`${words.length} highlighted text(s) with letters cut off, lost in the dark: ${shown}`], looked };
}
