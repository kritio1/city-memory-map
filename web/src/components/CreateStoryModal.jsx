import { useState } from 'react';
import { EMOTIONS, EMOTION_KEYS } from '../emotions.js';
import { api } from '../api.js';

const CAPSULES = [
  { id: 'none', label: '立即公开', note: '所有人都能看见' },
  { id: '1y', label: '1 年后', note: '先封存，再重逢' },
  { id: '3y', label: '3 年后', note: '给未来的一个约定' },
  { id: 'custom', label: '自定义', note: '选一个特别的日子' },
];

const DAY = 86400000;

export default function CreateStoryModal({ position, user, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', content: '', emotion: 'nostalgic', city: '', address: '',
    isAnonymous: false, capsule: 'none', customDate: '',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  function pickFiles(e) {
    const picked = Array.from(e.target.files || []).slice(0, 4);
    setFiles(picked);
    setPreviews(picked.map((f) => URL.createObjectURL(f)));
  }

  function revealAt() {
    if (form.capsule === 'none') return '';
    if (form.capsule === '1y') return new Date(Date.now() + 365 * DAY).toISOString();
    if (form.capsule === '3y') return new Date(Date.now() + 3 * 365 * DAY).toISOString();
    if (form.capsule === 'custom' && form.customDate) {
      return new Date(`${form.customDate}T23:59:59`).toISOString();
    }
    return '';
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.content.trim()) return setError('写下一点什么吧，哪怕只有一句。');
    if (!user) return setError('先在右上角取个名字，才能留下故事。');

    setBusy(true);
    const payload = new FormData();
    ['title', 'content', 'emotion', 'city', 'address', 'isAnonymous'].forEach((key) => {
      payload.append(key, String(form[key]));
    });
    payload.append('lng', String(position.lng));
    payload.append('lat', String(position.lat));
    const at = revealAt();
    if (form.capsule !== 'none' && !at) {
      setBusy(false);
      return setError('请选择公开的日期。');
    }
    if (at) payload.append('revealAt', at);
    files.forEach((file) => payload.append('photos', file));

    try {
      const data = await api.create(payload);
      onCreated(data.story);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-label="创建一个故事">
        <button type="button" className="modal__close" onClick={onClose} aria-label="关闭">×</button>
        <p className="modal__eyebrow">NEW MEMORY · {position.lat.toFixed(4)}, {position.lng.toFixed(4)}</p>
        <h2 className="modal__title">在这里，留下一个故事</h2>

        <form onSubmit={submit} className="form">
          <label className="field">
            <span className="field__label">标题 <em>选填</em></span>
            <input
              value={form.title} onChange={(e) => set({ title: e.target.value })}
              placeholder="我第一次表白的长椅" maxLength={60}
            />
          </label>

          <label className="field">
            <span className="field__label">故事正文</span>
            <textarea
              value={form.content} onChange={(e) => set({ content: e.target.value })}
              placeholder="那天发生了什么？你记得的细节，就是它值得被记住的理由。"
              rows={4} maxLength={2000} required
            />
          </label>

          <fieldset className="field field--group">
            <legend className="field__label">这份记忆的情绪</legend>
            <div className="chips">
              {EMOTION_KEYS.map((key) => (
                <button
                  type="button" key={key}
                  className={`chip ${form.emotion === key ? 'chip--active' : ''}`}
                  style={{ '--chip-color': EMOTIONS[key].color }}
                  onClick={() => set({ emotion: key })}
                  aria-pressed={form.emotion === key}
                >
                  <span className="chip__seal">{EMOTIONS[key].glyph}</span>{EMOTIONS[key].label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="form__row">
            <label className="field">
              <span className="field__label">城市</span>
              <input value={form.city} onChange={(e) => set({ city: e.target.value })} placeholder="上海" maxLength={40} />
            </label>
            <label className="field">
              <span className="field__label">地点描述 <em>选填</em></span>
              <input value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="武康路 · 老弄堂" maxLength={120} />
            </label>
          </div>

          <div className="field">
            <span className="field__label">照片 <em>最多 4 张</em></span>
            <label className="upload">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={pickFiles} />
              <span>＋ 添加照片</span>
            </label>
            {previews.length > 0 && (
              <div className="upload__preview">
                {previews.map((src, i) => <img key={src} src={src} alt={`待上传照片 ${i + 1}`} />)}
              </div>
            )}
          </div>

          <fieldset className="field field--group">
            <legend className="field__label">谁可以看到</legend>
            <div className="toggle-row">
              <button
                type="button" className={`toggle ${!form.isAnonymous ? 'is-active' : ''}`}
                onClick={() => set({ isAnonymous: false })} aria-pressed={!form.isAnonymous}
              >署名 · {user?.nickname || '你的昵称'}</button>
              <button
                type="button" className={`toggle ${form.isAnonymous ? 'is-active' : ''}`}
                onClick={() => set({ isAnonymous: true })} aria-pressed={form.isAnonymous}
              >匿名 · 隐藏作者</button>
            </div>
          </fieldset>

          <fieldset className="field field--group">
            <legend className="field__label">时间胶囊</legend>
            <div className="capsule-options">
              {CAPSULES.map((opt) => (
                <button
                  type="button" key={opt.id}
                  className={`capsule-option ${form.capsule === opt.id ? 'is-active' : ''}`}
                  onClick={() => set({ capsule: opt.id })}
                  aria-pressed={form.capsule === opt.id}
                >
                  <strong>{opt.label}</strong><small>{opt.note}</small>
                </button>
              ))}
            </div>
            {form.capsule === 'custom' && (
              <label className="field field--inline">
                <span className="field__label">公开日期</span>
                <input type="date" value={form.customDate} onChange={(e) => set({ customDate: e.target.value })} />
              </label>
            )}
            <p className="field__hint">封存期间，只有你能看见这段记忆；到期后自动向所有人公开。</p>
          </fieldset>

          {error && <p className="form__error" role="alert">{error}</p>}

          <div className="modal__actions">
            <button type="button" className="button button--ghost" onClick={onClose}>再想想</button>
            <button type="submit" className="button button--seal" disabled={busy}>
              {busy ? '正在封存…' : form.capsule === 'none' ? '留下这段记忆' : '封存这段记忆'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
