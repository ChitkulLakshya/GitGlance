export interface Recent {
  fullName: string;
  score: number;
  avatarUrl: string;
}

const KEY = "gitglance:recent";
const MAX = 6;

export const readRecents = (): Recent[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((r) => typeof r?.fullName === "string" && typeof r?.score === "number") : [];
  } catch {
    return []; // Storage blocked or damaged: the list is a convenience, start over.
  }
};

const write = (recents: Recent[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(recents));
  } catch {
    // Private mode or full storage. Nothing useful to do.
  }
};

export const addRecent = (recent: Recent) =>
  write([recent, ...readRecents().filter((r) => r.fullName.toLowerCase() !== recent.fullName.toLowerCase())].slice(0, MAX));

export const clearRecents = () => write([]);
