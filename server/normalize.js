// Turns tiktok-live-connector messages into plain values. v2.6 (proto v3) renamed most fields; older names are kept as fallbacks.
export const userName = (d) => d.user?.nickname || d.user?.displayId || d.user?.uniqueId || d.uniqueId || 'izleyici';

const firstUrl = (p) => (typeof p === 'string' ? p : p?.urlList?.[0] || p?.urls?.[0] || p?.url?.[0] || p?.mUrls?.[0]);
export function avatar(d) {
  const u = d.user || d;
  const url = firstUrl(u.avatarThumb) || firstUrl(u.profilePicture) || firstUrl(u.avatarMedium) || firstUrl(u.profilePictureUrl) || '';
  return /^https:\/\//.test(url) ? url : '';
}

// null while a gift streak is still running, so a combo is counted once, when it ends
export function readGift(d) {
  const g = d.gift || d.giftDetails || {}, ext = d.extendedGiftInfo || {};
  const type = Number(g.type ?? g.giftType ?? d.giftType ?? ext.type ?? 0);
  if (type === 1 && !Number(d.repeatEnd)) return null;
  return {
    user: userName(d), avatar: avatar(d),
    name: g.name || g.giftName || ext.name || d.giftName || `gift#${d.giftId}`,
    diamonds: Number(g.diamondCount || ext.diamond_count || d.diamondCount) || 1,
    count: Number(d.repeatCount) || 1,
  };
}
export const readLike = (d) => ({ user: userName(d), avatar: avatar(d), count: Number(d.count ?? d.likeCount) || 1 });

// gift name first, then its diamond value
export function mapGift(cfg, name, diamonds) {
  const n = String(name || '').toLowerCase();
  const hit = cfg.gifts.find((g) => g.name.toLowerCase() === n) || (cfg.diamondTiers || []).find((t) => diamonds >= t.min && diamonds <= t.max);
  return { action: hit?.action || 'thanks', amount: hit?.amount || 0, icon: hit?.icon || '🎁' };
}
