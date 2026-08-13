export function getRecommendations(clothes, { skinTone, bodyType, style }) {
  const matchesBody = (item) =>
    item.skinTones.includes(skinTone) && item.bodyTypes.includes(bodyType);

  const exact = clothes.filter(
    (item) => matchesBody(item) && (!style || item.style === style)
  );

  if (exact.length) return exact;

  const bodyOnly = clothes.filter(matchesBody);
  if (bodyOnly.length) return bodyOnly;

  return clothes.slice(0, 3);
}
