import { useCallback, useEffect, useState } from 'react';
import { bookmarkKeyOf, getBookmarkKeys, toggleBookmark } from './db';
import { Question } from './types';

/** Saved-question state for one profile. Guests (profileId null) cannot save. */
export function useBookmarks(profileId: number | null) {
  const [keys, setKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (profileId === null) return;
    getBookmarkKeys(profileId).then(setKeys).catch(() => {});
  }, [profileId]);

  const toggle = useCallback(
    async (q: Question) => {
      if (profileId === null) return;
      const nowSaved = await toggleBookmark(profileId, q);
      setKeys((cur) => {
        const next = new Set(cur);
        if (nowSaved) next.add(bookmarkKeyOf(q));
        else next.delete(bookmarkKeyOf(q));
        return next;
      });
    },
    [profileId]
  );

  const isSaved = useCallback((q: Question) => keys.has(bookmarkKeyOf(q)), [keys]);
  return { enabled: profileId !== null, isSaved, toggle };
}
