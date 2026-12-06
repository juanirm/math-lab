import { useEffect, useState } from 'react';
import { listKidAssignments, type KidAssignment } from '../../storage';

/** A kid's homework that isn't finished yet, newest first. */
export function useKidHomework(profileId: string | undefined): KidAssignment[] {
  const [list, setList] = useState<KidAssignment[]>([]);
  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void listKidAssignments(profileId).then((all) => {
      if (!cancelled) setList(all.filter((k) => !k.progress.finishedAt));
    });
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  return list;
}
