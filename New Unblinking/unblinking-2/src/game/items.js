// Weapon and item data. Add an entry here (plus a model in models.js) and it works everywhere.
// base/tip are metres along the blade; handling is how quickly the weapon follows your hand (lower = heavier).
export const WEAPONS = {
  iron: { name: 'Metal Sword', dmg: 20, min: 1.7, ref: 4, base: .12, tip: .86, r: .05, handling: 60, hol: 'hip', color: 0xaeb6c8, ab: 'crescent', cd: 6, desc: 'Plain. Honest. It has never blinked.' },
  bone: { name: 'Bone Dagger', dmg: 15, min: 1.3, ref: 3, base: .06, tip: .4, r: .05, handling: 99, hol: 'hip', color: 0xe8dcc0, ab: 'flurry', cd: 5, icd: .16, desc: 'Fast and short. Someone is still attached to it, emotionally.' },
  heavy: { name: 'Heavy Iron Sword', dmg: 46, min: 1.9, ref: 3.6, base: .2, tip: 1.25, r: .08, handling: 13, hol: 'back', color: 0x7d8496, ab: 'quake', cd: 9, heavy: 1, icd: .5, desc: 'Slow. Swing from the shoulder and mean it.' },
  twin: { name: 'Twin Blades', dmg: 17, min: 1.6, ref: 3.8, base: .1, tip: .66, r: .05, handling: 90, hol: 'hip', pair: 1, color: 0xc9a0d8, ab: 'flurry', cd: 6, icd: .18, desc: 'One for each hand. They hum when apart.' },
  spear: { name: 'Crystal Spear', dmg: 30, min: 1.3, ref: 3, base: .55, tip: 1.65, r: .06, handling: 34, hol: 'back', color: 0x7fe3e8, ab: 'lance', cd: 6, desc: 'Thrust. Keep the world at arm\'s length, and then some.' },
  light: { name: 'The Pure Light', dmg: 78, min: 1.5, ref: 4, base: .12, tip: 1.02, r: .08, handling: 80, hol: null, color: 0xffe9a8, ab: 'dawn', cd: 7, light: 1, snd: 'whoosh_light', hitSnd: 'hit_light', icd: .26, desc: 'Forged from the first light. It only wakes for the great ones.' },
  // only the server's owner can hold this. Never sold, found, stored or saved
  judge: { name: 'The Last Blink', dmg: 150, min: 1.6, ref: 3.8, base: .25, tip: 1.62, r: .12, handling: 34, hol: null, own: 1, color: 0xff2a4a, ab: 'dawn', cd: 6, snd: 'whoosh_heavy', hitSnd: 'hit_light', icd: .3, desc: 'Yours alone. Hold the trigger until it glows, then strike a player: they are banned. Uncharged, it only hurts creatures.' },
  hammer: { name: 'Stormbound Hammer', dmg: 62, min: 1.8, ref: 3.4, base: .35, tip: .62, r: .14, handling: 16, hol: 'hip', color: 0x8fc4ff, ab: 'storm', cd: 9, heavy: 1, throwable: 1, icd: .45, price: 520, need: 2, desc: 'Swing it, charge it, throw it. It always comes back. There is a storm asleep inside.' },
  rings: { name: 'Astral Rings', dmg: 36, min: 1.2, ref: 2.6, fist: 1, r: .2, base: 0, tip: .1, handling: 99, hol: 'hip', pair: 1, worn: 1, color: 0xffb45c, ab: 'barrier', cd: 9, icd: .2, price: 640, need: 3, desc: 'Five to each arm. Punch to throw them. They always return.' },
  scythes: { name: 'Shadow Scythes', dmg: 40, min: 1.6, ref: 3.8, base: .35, tip: .85, r: .1, handling: 45, hol: 'back', pair: 1, color: 0xa05cff, ab: 'reap', cd: 7, icd: .24, price: 480, need: 2, leech: .07, desc: 'They drink a little of what they cut, and share.' },
  greatsword: { name: 'Crystal Greatsword', dmg: 74, min: 1.9, ref: 3.6, base: .22, tip: 1.4, r: .1, handling: 12, hol: 'back', color: 0xff8fd0, ab: 'quake', cd: 8, heavy: 1, icd: .5, price: 820, need: 4, desc: 'It grew. Nobody planted it.' },
  voids: { name: 'Void Daggers', dmg: 38, min: 1.3, ref: 3, base: .06, tip: .44, r: .06, handling: 99, hol: 'hip', pair: 1, color: 0x6a5cff, ab: 'step', cd: 4, icd: .15, hidden: 'Ring Trial, Mountain of Hopes', desc: 'Step through the place where you are not.' },
  ancient: { name: 'Ancient Spear', dmg: 56, min: 1.3, ref: 3, base: .5, tip: 1.75, r: .07, handling: 28, hol: 'back', color: 0xffd27a, ab: 'lance', cd: 6, throwable: 1, hidden: 'Behind the Mountain', desc: 'Older than the mountain. Remembers being thrown.' },
  chains: { name: 'Chains of Light', dmg: 44, min: 2, ref: 6, whip: 1, base: .1, tip: 2.6, r: .12, handling: 99, hol: 'hip', color: 0xfff0b0, ab: 'bind', cd: 8, icd: .28, price: 900, need: 4, desc: 'A long bright argument. Crack it.' },
  gaunt: { name: 'Hollow Gauntlets', dmg: 48, min: 1.4, ref: 2.8, fist: 1, r: .17, base: 0, tip: .12, handling: 99, hol: 'hip', pair: 1, worn: 1, color: 0x5cffc0, ab: 'pulse', cd: 7, icd: .22, price: 300, need: 1, desc: 'Hands that belonged to something larger.' },
};
export const SHOP = ['gaunt', 'scythes', 'hammer', 'rings', 'greatsword', 'chains', 'voids', 'ancient'];
// Weapons that gain powers instead of only getting sharper. One entry per upgrade.
export const PATHS = {
  hammer: [
    { hopes: 150, shard: 4, name: 'Skyward Pull', d: 'Hold it above your head and press B: it hauls you up. Swing down to crash.' },
    { hopes: 300, shard: 8, name: 'Lightning Road', d: 'Hold it forward and press B: lightning runs along the ground.' },
    { hopes: 600, shard: 16, name: 'Stormfall', d: 'Landing from the pull splits into five roads of lightning.' },
    { hopes: 1000, shard: 30, name: 'The Golden Storm', d: 'The lightning turns gold and hits more than twice as hard.' }],
  rings: [
    { hopes: 150, shard: 4, name: 'Orbit', d: 'Thrown rings follow your arm for a while and catch attacks. Trigger throws them back.' },
    { hopes: 300, shard: 8, name: 'Stepping Stars', d: 'They follow for longer, and you can jump on them.' },
    { hopes: 1000, shard: 30, name: 'Fixed Stars', d: 'Squeeze grip to lock rings in the air, again to call them. B fires lasers from them.' }],
};
export const maxLv = id => PATHS[id]?.length || 5;
// what each power costs, out of 100. Mana comes back from kills made with plain strikes.
export const MANA = { crescent: 20, flurry: 30, quake: 30, lance: 22, dawn: 25, barrier: 35, reap: 30, step: 15, bind: 35, pulse: 25, leap: 20, line: 30, leapLine: 25, laser: 30 };
export const ABILITY = { crescent: 'Crescent - a flying cut', flurry: 'Flurry - six seconds of speed', quake: 'Quake - ground shock', lance: 'Lance - piercing bolt', dawn: 'Dawn - a wave of light', storm: 'Storm - lightning falls', barrier: 'Barrier - spinning rings', reap: 'Reap - circling scythes', step: 'Void Step - pass through', bind: 'Bind - chain them still', pulse: 'Pulse - hurl them away' };
export const ITEMS = {
  dew: { name: 'Dew Flask', color: 0xff5c7a, max: 9, heal: 45, desc: 'Bring to your mouth, or pull the trigger. Restores 45.' },
  broth: { name: 'Moonbroth', color: 0xffd0f0, max: 5, heal: 120, desc: 'Restores 120. Do not look at what is looking back.' },
  bomb: { name: 'Blink Bomb', color: 0xfff2a0, max: 9, throwable: 1, desc: 'Throw it. Things that watch will wish they had not.' },
  ward: { name: 'Lidded Charm', color: 0x7fd8ff, max: 5, desc: 'Pull the trigger. Halves harm for 15 seconds.' },
  shard: { name: 'Eyeglass Shard', color: 0x9fe8ff, max: 99, desc: 'The blacksmith uses these to improve weapons.' },
  ember: { name: 'Cold Ember', color: 0xff9a4a, max: 99, desc: 'Rare. Needed for the finest upgrades.' },
  key: { name: 'Toothed Key', color: 0xd8b060, max: 9, key: 1, desc: 'Hold it against a locked chest.' },
  keepsake: { name: 'Keepsake', color: 0xe8a0ff, max: 9, desc: 'Somebody small lost this. Sister Wen is looking for five.' },
  heart: { name: 'Heart Fragment', color: 0xff3050, max: 9, desc: 'Pull the trigger to add 10 to your health, forever.' },
};
export const HOLS = ['hip', 'back', 'hip2', 'b1', 'b2'];
export const HOLNAME = { hip: 'Left hip sheath', back: 'Over the shoulder', hip2: 'Right hip', b1: 'Belt, left', b2: 'Belt, right' };
export const isWeapon = it => !!it && !!WEAPONS[it.id];
export const defOf = it => WEAPONS[it.id] || ITEMS[it.id];
export const weaponDamage = (id, lv) => WEAPONS[id].dmg * (1 + .18 * (lv || 0));
export const upgradeCost = (id, lv) => PATHS[id]?.[lv] ? { hopes: PATHS[id][lv].hopes, shard: PATHS[id][lv].shard, ember: 0 } : ({ hopes: 40 + lv * 55 + lv * lv * 20, shard: 2 + lv * 2, ember: lv >= 3 ? lv - 2 : 0 });
export const LOOKS = [{ id: 'plain', name: 'Plain', c: 0x6b5a86, g: 0x4a3f63 }, { id: 'winged', name: 'Winged Mask', c: 0xc87a9a, g: 0x8a3f5c, from: 'winged' }, { id: 'brood', name: 'Brood Mask', c: 0xc9a05a, g: 0x7a5528, from: 'brood' }, { id: 'watcher', name: 'Watcher Mask', c: 0x4fb08c, g: 0x235c48, from: 'watcher' }, { id: 'saint', name: 'Saint Mask', c: 0xd8d4c4, g: 0x8e8a7c, from: 'saint' }, { id: 'crown', name: 'Crowned Mask', c: 0xd8a83c, g: 0x7a2f28, from: 'crowned' }, { id: 'harb', name: 'Harbinger Mask', c: 0x5a4ad0, g: 0x241c66, from: 'harbinger' }, { id: 'moon', name: 'The Open Eye', c: 0xfff0d0, g: 0xb02a4a, from: 'moon' }];

export const abilityText = (id, lv) => id === 'hammer' ? (lv ? PATHS.hammer.slice(0, lv).map(p => p.name).join(', ') : 'Asleep. Harrow can wake it.') : id === 'rings' ? ['Barrier', ...PATHS.rings.slice(0, lv).map(p => p.name)].join(', ') : `${ABILITY[WEAPONS[id].ab]} (${MANA[WEAPONS[id].ab]} mana)`;
