/**
 * 隐私与时间公开边界 —— 所有可见性判断只在服务端执行，
 * 客户端传入的时间/身份一律不信任。
 */

export function isRevealed(story, now = Date.now()) {
  if (!story.revealAt) return true; // 普通故事，无时间胶囊
  const t = new Date(story.revealAt).getTime();
  return Number.isFinite(t) && t <= now;
}

export function isOwner(story, user) {
  return Boolean(user && story.authorId === user.id);
}

/** 未到期的时间胶囊：仅作者可见 */
export function canView(story, user, now = Date.now()) {
  return isOwner(story, user) || isRevealed(story, now);
}

/** 输出给客户端前脱敏：匿名故事对非作者彻底隐藏作者身份 */
export function toPublicStory(story, users, viewer, now = Date.now()) {
  const owner = isOwner(story, viewer);
  const rawAuthor = users.find((u) => u.id === story.authorId);
  const hideAuthor = story.isAnonymous && !owner;

  return {
    id: story.id,
    title: story.title || '',
    content: story.content,
    emotion: story.emotion,
    location: {
      lng: story.lng,
      lat: story.lat,
      city: story.city || '',
      address: story.address || '',
    },
    photos: story.photos || [],
    isAnonymous: Boolean(story.isAnonymous),
    isCapsule: Boolean(story.revealAt),
    revealAt: story.revealAt || null,
    revealed: isRevealed(story, now),
    isMine: owner,
    author: hideAuthor
      ? null
      : rawAuthor
        ? { id: rawAuthor.id, nickname: rawAuthor.nickname }
        : null,
    authorName: hideAuthor ? '匿名旅人' : rawAuthor?.nickname || '未知',
    createdAt: story.createdAt,
    updatedAt: story.updatedAt,
  };
}
