export const KEYS = {
  code: "code",
  theme: "theme",
  scene: "scene",
} as const;

export const storage = {
  read: (key: string) => localStorage.getItem(key),
  write: (key: string, value: string) => localStorage.setItem(key, value),
};
