// Från OpenStreetMaps taggar till det som appen visar: parkeringar och uthyrare. Används av workern och av veckans datahämtning.
const ORD = /kajak|kayak|kajakk|kanot|kanuu|kanootti|canoe|süst|sysät|melonta|paddl|paddel|(^|[^a-z])sup([^a-z]|$)|paadilaenutus|baidar/i;
const stad = o => { for (const k in o) if (o[k] === undefined || o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; return o; };
const femte = p => p.map(v => Math.round(v * 1e5) / 1e5);
const lank = t => { const w = t.website || t['contact:website'] || t.url; return w ? (/^https?:\/\//i.test(w) ? w : 'https://' + w).slice(0, 200) : undefined; };
export function parkering({ p, t }) {
  if (/^(private|no|customers|permit|residents|delivery)$/.test(t.access || '') || /^(street_side|lane|on_kerb|half_on_kerb|shoulder)$/.test(t.parking || '') || /disabled only/i.test(t.description || '')) return null;
  // boende-, hyres- och personalparkeringar syns i kartan men är inte för besökare
  if (/boende|hyresg|privat|förhyrd|personal|endast kund|kundparkering|besök till/i.test([t.name, t.description, t.operator, t['access:conditional']].join(' ')) && t.access !== 'yes') return null;
  return stad({ p: femte(p), n: t['name:sv'] || t.name, f: t.fee, pris: t.charge, max: t.maxstay || t['maxstay:conditional'], ant: +t.capacity || undefined, hus: /multi-storey|underground/.test(t.parking || '') ? 1 : undefined, pr: t.park_ride && t.park_ride !== 'no' ? 1 : undefined, op: t.operator, zon: t.zone, w: lank(t) });
}
export function uthyrare({ p, t }) {
  const n = t['name:sv'] || t.name || '', ja = v => v && v !== 'no', hyr = t.amenity === 'boat_rental' || /^(boat_rental|canoe_hire)$/.test(t.shop || '') || ja(t.canoe_rental) || ja(t.kayak_rental) || ja(t.standup_paddleboard_rental) || /kayak|canoe|sup|paddle/i.test(t.rental || '') || (t.shop === 'rental' && ORD.test(n));
  if (!hyr && !(ORD.test(n) || /canoe|kayak/.test(t.sport || ''))) return null;
  if (!hyr && !(t.club || t.shop || /^(sports_centre|fitness_centre)$/.test(t.leisure || ''))) return null;
  const vad = (t.rental || '') + ' ' + (t.sport || '') + ' ' + n;
  return stad({ p: femte(p), n: n || undefined, typ: hyr ? 'u' : t.shop ? 'b' : 'k', v: [(ja(t.kayak_rental) || /kayak|kajak|süst/i.test(vad)) && 'kajak', (ja(t.canoe_rental) || /canoe|kanot|kanuu/i.test(vad)) && 'kanot', (ja(t.standup_paddleboard_rental) || /(^|[^a-z])sup([^a-z]|$)/i.test(vad)) && 'SUP'].filter(Boolean), w: lank(t), tel: t.phone || t['contact:phone'], o: t.opening_hours, info: t.description });
}
