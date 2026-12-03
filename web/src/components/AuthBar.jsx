import { useState } from 'react';
import { api, setToken } from '../api.js';

export default function AuthBar({ user, onLogin, onLogout }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await api.login(name.trim());
      setToken(data.token);
      onLogin(data.user);
      setName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="auth auth--signed">
        <span className="auth__avatar" aria-hidden="true">{user.nickname.slice(0, 1)}</span>
        <span className="auth__name">{user.nickname}</span>
        <button type="button" className="link-button" onClick={onLogout}>退出</button>
      </div>
    );
  }

  return (
    <form className="auth" onSubmit={submit}>
      <label className="sr-only" htmlFor="nickname">你的昵称</label>
      <input
        id="nickname"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="取个名字，留下故事"
        maxLength={24}
        disabled={busy}
      />
      <button type="submit" disabled={busy || !name.trim()}>进入</button>
      {error && <span className="auth__error" role="alert">{error}</span>}
    </form>
  );
}
