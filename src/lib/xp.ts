// XP: her çözüm 2, her doğru +8, rozet puanları eklenir. Seviye eşiği kademeli artar.
export function xpFrom(attempts: number, correct: number, badgePoints: number) {
  return attempts * 2 + correct * 8 + badgePoints;
}
export function levelFrom(xp: number) {
  let level = 1, need = 200, floor = 0;
  while (xp >= floor + need) { floor += need; level++; need = Math.round(need * 1.15); }
  return { level, into: xp - floor, need };
}
