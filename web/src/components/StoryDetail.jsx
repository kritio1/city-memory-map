import { EMOTIONS, timeAgo, countdown } from '../emotions.js';

export default function StoryDetail({ story, onClose }) {
  if (!story) return null;
  const cfg = EMOTIONS[story.emotion] || EMOTIONS.calm;

  return (
    <aside className="detail" role="dialog" aria-label="故事详情">
      <button type="button" className="detail__close" onClick={onClose} aria-label="关闭详情">×</button>
      <div className="detail__stamp" style={{ '--stamp-color': cfg.color }} aria-hidden="true">
        <span>{cfg.glyph}</span>
        <small>{cfg.label}</small>
      </div>
      <h2 className="detail__title">{story.title || '一段没有标题的记忆'}</h2>
      <p className="detail__place">
        {story.location.address || story.location.city || '地图上的某处'} · {timeAgo(story.createdAt)}
      </p>
      <p className="detail__content">{story.content}</p>

      {story.photos?.length > 0 && (
        <div className="detail__photos">
          {story.photos.map((photo) => (
            <img key={photo.id} src={photo.url} alt="故事照片" loading="lazy" />
          ))}
        </div>
      )}

      <footer className="detail__footer">
        <span className="detail__author">{story.authorName}</span>
        {story.isCapsule && (
          <span className="detail__capsule">
            {story.revealed ? '时间胶囊已公开' : `火漆封存 · ${countdown(story.revealAt)}`}
          </span>
        )}
      </footer>
    </aside>
  );
}
