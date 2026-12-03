import { EMOTIONS, EMOTION_KEYS } from '../emotions.js';

const VIEWS = [
  { id: 'marker', label: '印记' },
  { id: 'cluster', label: '聚合' },
  { id: 'heat', label: '热力' },
];

const PERIODS = [
  { id: 'all', label: '全部时间' },
  { id: '7', label: '近 7 天' },
  { id: '30', label: '近 30 天' },
  { id: '365', label: '今年' },
];

export default function FilterBar({ cities, filters, onChange, total }) {
  const set = (patch) => onChange({ ...filters, ...patch });

  return (
    <section className="filter" aria-label="浏览筛选">
      <div className="filter__row">
        <label className="field field--inline">
          <span className="field__label">城市</span>
          <select value={filters.city} onChange={(e) => set({ city: e.target.value })}>
            <option value="all">全部城市</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field field--inline">
          <span className="field__label">时间</span>
          <select value={filters.period} onChange={(e) => set({ period: e.target.value })}>
            {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
      </div>

      <div className="filter__group">
        <span className="field__label">情绪</span>
        <div className="chips" role="group" aria-label="按情绪筛选">
          <button
            type="button"
            className={`chip ${filters.emotion === 'all' ? 'chip--active' : ''}`}
            onClick={() => set({ emotion: 'all' })}
            aria-pressed={filters.emotion === 'all'}
          >全部</button>
          {EMOTION_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`chip ${filters.emotion === key ? 'chip--active' : ''}`}
              style={{ '--chip-color': EMOTIONS[key].color }}
              onClick={() => set({ emotion: key })}
              aria-pressed={filters.emotion === key}
            >
              <span className="chip__seal">{EMOTIONS[key].glyph}</span>{EMOTIONS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter__footer">
        <div className="segmented" role="group" aria-label="地图展示方式">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={filters.view === v.id ? 'is-active' : ''}
              onClick={() => set({ view: v.id })}
              aria-pressed={filters.view === v.id}
            >{v.label}</button>
          ))}
        </div>
        <span className="filter__count">共 {total} 段记忆</span>
      </div>
    </section>
  );
}
