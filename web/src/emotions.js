/** 情绪标签配置：颜色为大地色系，与纸质调性一致；glyph 用于印章标记 */
export const EMOTIONS = {
  happy: { label: '开心', color: '#c8873a', glyph: '✦', note: '明亮的、轻盈的' },
  nostalgic: { label: '怀念', color: '#8a7a5c', glyph: '❖', note: '旧时光里的' },
  regret: { label: '遗憾', color: '#5c7180', glyph: '◇', note: '没能说出口的' },
  grateful: { label: '感谢', color: '#a85640', glyph: '✿', note: '被温柔对待的' },
  lonely: { label: '孤独', color: '#6b6480', glyph: '◌', note: '独自一个人的' },
  excited: { label: '心动', color: '#b8402e', glyph: '✧', note: '心跳加速的' },
  calm: { label: '平静', color: '#6f8065', glyph: '○', note: '刚刚好的' },
};

export const EMOTION_KEYS = Object.keys(EMOTIONS);

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const day = Math.floor(diff / 86400000);
  if (day <= 0) return '今天';
  if (day === 1) return '昨天';
  if (day < 30) return `${day} 天前`;
  if (day < 365) return `${Math.floor(day / 30)} 个月前`;
  return `${Math.floor(day / 365)} 年前`;
}

export function countdown(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return '已公开';
  const days = Math.ceil(diff / 86400000);
  if (days < 30) return `${days} 天后公开`;
  if (days < 365) return `${Math.floor(days / 30)} 个月后公开`;
  const years = (days / 365).toFixed(1).replace(/\.0$/, '');
  return `${years} 年后公开`;
}

/** 生成印章式标记图标（内联 SVG，无外部图片依赖） */
export function sealIcon(color, glyph, size = 38) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40">
    <path d="M20 1.8 36.4 11v18L20 38.2 3.6 29V11z" fill="${color}" stroke="#f7f2e7" stroke-width="2.2"/>
    <path d="M20 6.5 32 13.3v13.4L20 33.5 8 26.7V13.3z" fill="none" stroke="#f7f2e7" stroke-width="0.9" opacity="0.8"/>
    <text x="20" y="27" text-anchor="middle" font-size="17" fill="#f7f2e7" font-family="serif">${glyph}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
