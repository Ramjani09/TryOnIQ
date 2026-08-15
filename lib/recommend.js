export function pinRack(clothes, { skinTone, bodyType, style, recommendedIds }) {
  const base = getRecommendations(clothes, { skinTone, bodyType, style });
  if (!recommendedIds?.length) return base;

  const pinned = recommendedIds
    .map((id) => clothes.find((item) => item.id === id))
    .filter(Boolean)
    .filter((item) => !style || item.style === style);

  const rest = base.filter((item) => !pinned.some((pin) => pin.id === item.id));
  return [...pinned, ...rest];
}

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
