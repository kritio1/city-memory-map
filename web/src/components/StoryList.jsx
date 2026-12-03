import { EMOTIONS, timeAgo, countdown } from '../emotions.js';

export default function StoryList({ stories, selectedId, onSelect, tab, onTabChange, onDelete }) {
  const list = tab === 'mine' ? stories.filter((s) => s.isMine) : stories;
  const capsules = stories.filter((s) => s.isMine && s.isCapsule && !s.revealed).length;

  return (
    <section className="story-panel" aria-label="故事列表">
      <div className="tabs" role="tablist">
        <button
          type="button" role="tab" aria-selected={tab === 'all'}
          className={tab === 'all' ? 'is-active' : ''}
          onClick={() => onTabChange('all')}
        >故事流</button>
        <button
          type="button" role="tab" aria-selected={tab === 'mine'}
          className={tab === 'mine' ? 'is-active' : ''}
          onClick={() => onTabChange('mine')}
        >我的记忆 {capsules > 0 && <span className="tabs__badge">{capsules} 个封存</span>}</button>
      </div>

      <div className="story-list">
        {list.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__seal" aria-hidden="true">◌</span>
            <p>{tab === 'mine' ? '你还没有留下故事。点击地图任意位置开始。' : '这个筛选条件下暂时没有故事。'}</p>
          </div>
        )}
        {list.map((story) => {
          const cfg = EMOTIONS[story.emotion] || EMOTIONS.calm;
          return (
            <article
              key={story.id}
              className={`story-card ${selectedId === story.id ? 'is-selected' : ''}`}
              onClick={() => onSelect(story.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(story.id); } }}
              tabIndex={0}
              role="button"
              aria-label={`查看故事：${story.title || story.location.city}`}
            >
              <div className="story-card__seal" style={{ backgroundColor: cfg.color }} aria-hidden="true">
                {cfg.glyph}
              </div>
              <div className="story-card__body">
                <div className="story-card__head">
                  <h3>{story.title || story.location.city || '一段记忆'}</h3>
                  {story.isCapsule && (
                    <span className={`capsule-tag ${story.revealed ? 'is-revealed' : ''}`}>
                      {countdown(story.revealAt)}
                    </span>
                  )}
                </div>
                <p className="story-card__excerpt">{story.content}</p>
                <div className="story-card__meta">
                  <span>{story.location.city || '未标注城市'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeAgo(story.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{story.authorName}</span>
                </div>
              </div>
              {tab === 'mine' && (
                <button
                  type="button" className="story-card__delete"
                  onClick={(e) => { e.stopPropagation(); onDelete(story.id); }}
                  aria-label="删除这个故事"
                >×</button>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
