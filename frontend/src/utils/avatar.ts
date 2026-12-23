/** Stable color, so a user always has the same placeholder. */
export function getAvatarColor(userId: number): string {
  // Multiples of the golden angle are spread evenly around the color wheel.
  const hue = Math.round(userId * 137.508) % 360;
  return `hsl(${hue}, 45%, 42%)`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0][0] ?? '?');
  return letters.toUpperCase();
}
