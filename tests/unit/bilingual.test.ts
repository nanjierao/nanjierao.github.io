// Chinese and English side by side (D98): marking the Chinese in an English column, and the
// frame a wide table scrolls in.
import { describe, expect, it } from 'vitest';
import { frameTables, markChinese } from '../../src/lib/bilingual.ts';

describe('markChinese (WCAG 3.1.2: language of parts)', () => {
  it('wraps each run of Chinese in its own lang="zh-CN" span and keeps every character', () => {
    const html = '<p>The Chinese 令 means an order, and 界面 means a border.</p>';
    const marked = markChinese(html);
    expect(marked).toBe(
      '<p>The Chinese <span lang="zh-CN">令</span> means an order, and <span lang="zh-CN">界面</span> means a border.</p>',
    );
    expect(marked.replace(/<[^>]+>/g, '')).toBe(html.replace(/<[^>]+>/g, ''));
  });

  it('keeps a Chinese phrase with its quotes, numbers and punctuation in one span', () => {
    expect(markChinese('<td>「令」甲骨文 / people gathered</td>')).toBe(
      '<td><span lang="zh-CN">「令」甲骨文</span> / people gathered</td>',
    );
    expect(markChinese('2026 年 3 月，定名为「词元」（试用） / In March 2026')).toBe(
      '2026 <span lang="zh-CN">年 3 月，定名为「词元」（试用）</span> / In March 2026',
    );
  });

  it('leaves tags, attributes and text that already names its language alone', () => {
    expect(markChinese('<a href="https://example.org/令" title="命令">link</a>')).toBe(
      '<a href="https://example.org/令" title="命令">link</a>',
    );
    expect(markChinese('<p lang="zh-CN">中文 <em>强调</em></p><p>后面 after</p>')).toBe(
      '<p lang="zh-CN">中文 <em>强调</em></p><p><span lang="zh-CN">后面</span> after</p>',
    );
    expect(markChinese('<p>before<br>中文<img src="x.svg" alt="图">after</p>')).toBe(
      '<p>before<br><span lang="zh-CN">中文</span><img src="x.svg" alt="图">after</p>',
    );
    expect(markChinese('No Chinese here, only "quotes" &amp; entities.')).toBe(
      'No Chinese here, only "quotes" &amp; entities.',
    );
    expect(markChinese('')).toBe('');
  });
});

describe('frameTables', () => {
  it('puts each table in a named frame that scrolls and takes keyboard focus', () => {
    const framed = frameTables('<p>x</p><table><tr><td>1</td></tr></table>', 'CLI, "word" by word');
    expect(framed).toBe(
      '<p>x</p><div class="table-wrap table-wrap--wide" role="region" tabindex="0" aria-label="CLI, &quot;word&quot; by word"><table><tr><td>1</td></tr></table></div>',
    );
    expect(frameTables('<p>No table.</p>', 'x')).toBe('<p>No table.</p>');
  });
});
