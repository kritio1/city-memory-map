import { useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import MapCanvas from './components/MapCanvas.jsx';
import FilterBar from './components/FilterBar.jsx';
import StoryList from './components/StoryList.jsx';
import StoryDetail from './components/StoryDetail.jsx';
import CreateStoryModal from './components/CreateStoryModal.jsx';
import AuthBar from './components/AuthBar.jsx';

const DAY = 86400000;
const DEFAULT_FILTERS = { city: 'all', emotion: 'all', period: 'all', view: 'marker' };

export default function App() {
  const [stories, setStories] = useState([]);
  const [cities, setCities] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [tab, setTab] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [position, setPosition] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api.meta().then((d) => alive && setCities(d.cities || [])).catch(() => {});
    if (getToken()) {
      api.me().then((d) => alive && setUser(d.user)).catch(() => setToken(null));
    }
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.stories({ city: filters.city, emotion: filters.emotion })
      .then((d) => { if (alive) setStories(d.stories || []); })
      .catch((err) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [filters.city, filters.emotion, user]);

  const visibleStories = useMemo(() => {
    if (filters.period === 'all') return stories;
    const cutoff = Date.now() - Number(filters.period) * DAY;
    return stories.filter((s) => new Date(s.createdAt).getTime() >= cutoff);
  }, [stories, filters.period]);

  const selected = stories.find((s) => s.id === selectedId) || null;

  function handleSelect(id) {
    setSelectedId((prev) => (prev === id ? null : id));
  }

  function handleCreated(story) {
    if (filters.city !== 'all' && story.location.city !== filters.city) return;
    if (filters.emotion !== 'all' && story.emotion !== filters.emotion) return;
    setStories((list) => [story, ...list]);
    setSelectedId(story.id);
  }

  async function handleDelete(id) {
    if (!window.confirm('确定删除这段记忆吗？此操作不可恢复。')) return;
    try {
      await api.remove(id);
      setStories((list) => list.filter((s) => s.id !== id));
      setSelectedId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setSelectedId(null);
  }

  return (
    <div className="app grain">
      <header className="topbar reveal">
        <div className="brand">
          <img className="brand__seal" src="/logo-c.svg" alt="" aria-hidden="true" />
          <div>
            <h1>城市记忆地图</h1>
            <p>每一处，都有人记得</p>
          </div>
        </div>
        <AuthBar
          user={user}
          onLogin={setUser}
          onLogout={handleLogout}
        />
      </header>

      <main className="layout">
        <aside className="sidebar reveal">
          <FilterBar cities={cities} filters={filters} onChange={setFilters} total={visibleStories.length} />
          <StoryList
            stories={visibleStories}
            selectedId={selectedId}
            onSelect={handleSelect}
            tab={tab}
            onTabChange={setTab}
            onDelete={handleDelete}
          />
          <footer className="sidebar__footer">
            {loading ? '正在翻开城市记忆…' : '封存的故事只有你能看见 · 到期自动公开'}
          </footer>
        </aside>

        <div className="map-area reveal">
          <MapCanvas
            stories={visibleStories}
            view={filters.view}
            selectedId={selectedId}
            onSelect={handleSelect}
            onCreate={({ lat, lng }) => setPosition({ lat, lng })}
          />
          <StoryDetail story={selected} onClose={() => setSelectedId(null)} />
        </div>
      </main>

      {position && (
        <CreateStoryModal
          position={position}
          user={user}
          onClose={() => setPosition(null)}
          onCreated={handleCreated}
        />
      )}

      {error && (
        <div className="toast" role="alert" onClick={() => setError('')}>
          {error}<span aria-hidden="true">×</span>
        </div>
      )}
    </div>
  );
}
