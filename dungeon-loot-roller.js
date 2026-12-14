'use strict';

/**
 * @file 15-dungeon-loot-roller.js
 * @description Weighted-rarity dungeon loot roller: rarity tiers are drawn
 * by weight (common items dominate, legendaries are rare), then a
 * procedural item name and level-scaled stats are generated per roll.
 * Randomness uses `node:crypto` for unbiased integer draws.
 * Run with `node 20-unique-codes/15-dungeon-loot-roller.js`.
 */

const { randomInt } = require('node:crypto');

/**
 * Rarity tiers with drop weights and stat multipliers.
 * @type {Array<{name: string, weight: number, multiplier: number, colour: string}>}
 */
const RARITIES = [
  { name: 'common', weight: 55, multiplier: 1, colour: '\x1b[37m' },
  { name: 'uncommon', weight: 28, multiplier: 1.4, colour: '\x1b[32m' },
  { name: 'rare', weight: 12, multiplier: 2, colour: '\x1b[34m' },
  { name: 'epic', weight: 4, multiplier: 3, colour: '\x1b[35m' },
  { name: 'legendary', weight: 1, multiplier: 5, colour: '\x1b[33m' },
];

const RESET = '\x1b[0m';

/**
 * Procedural name fragments per item slot.
 * @type {Object<string, {prefixes: string[], cores: string[], suffixes: string[]}>}
 */
const NAME_PARTS = {
  weapon: {
    prefixes: ['Iron', 'Shrite', 'Ember', 'Frost', 'Shadow', 'Storm', 'Runed', 'Ancient'],
    cores: ['Sword', 'Axe', 'Mace', 'Bow', 'Dagger', 'Staff', 'Halberd', 'Wand'],
    suffixes: ['of Embers', 'of the Deep', 'of Dawn', 'of Whispers', 'of Stone', ''],
  },
  armour: {
    prefixes: ['Leather', 'Chain', 'Plate', 'Dragonscale', 'Mithril', 'Oak', 'Studded'],
    cores: ['Helm', 'Breastplate', 'Boots', 'Gauntlets', 'Shield', 'Cloak'],
    suffixes: ['of the Bear', 'of Warding', 'of the Hawk', 'of Iron', ''],
  },
  trinket: {
    prefixes: ['Lucky', 'Whispering', 'Glowing', 'Ancient', 'Sleeping', 'Hungry'],
    cores: ['Amulet', 'Ring', 'Charm', 'Orb', 'Talisman', 'Locket'],
    suffixes: ['of Fortune', 'of Embers', 'of the Deep', 'of Stars', ''],
  },
};

/**
 * Roll a rarity by cumulative weights (crypto-unbiased draw).
 * @returns {{name: string, weight: number, multiplier: number, colour: string}} Chosen rarity tier.
 */
function rollRarity() {
  const total = RARITIES.reduce((sum, r) => sum + r.weight, 0);
  let draw = randomInt(0, total);
  for (const rarity of RARITIES) {
    if (draw < rarity.weight) return rarity;
    draw -= rarity.weight;
  }
  return RARITIES[0];
}

/**
 * Pick a random element with a crypto-backed index.
 * @template T
 * @param {T[]} list - Non-empty list.
 * @returns {T} Random element.
 */
function pick(list) {
  return list[randomInt(0, list.length)];
}

/**
 * Generate one loot item.
 * @param {{level?: number, slot?: string}} [options] - Character level scaling stats; forced slot ('weapon'|'armour'|'trinket') or random.
 * @returns {{name: string, slot: string, rarity: string, attack: number, defence: number, value: number, level: number}}
 */
function generateLoot(options = {}) {
  const level = options.level ?? randomInt(1, 21);
  const slot = options.slot && NAME_PARTS[options.slot] ? options.slot : pick(Object.keys(NAME_PARTS));
  const rarity = rollRarity();
  const parts = NAME_PARTS[slot];
  const suffix = pick(parts.suffixes);
  const name = `${pick(parts.prefixes)} ${pick(parts.cores)}${suffix ? ` ${suffix}` : ''}`;
  const base = (4 + level * 1.5) * rarity.multiplier;
  const variance = () => Math.round(base * (0.75 + randomInt(0, 51) / 100));
  const stats = slot === 'weapon'
    ? { attack: variance(), defence: Math.round(variance() / 5) }
    : slot === 'armour'
      ? { attack: Math.round(variance() / 5), defence: variance() }
      : { attack: Math.round(variance() / 2), defence: Math.round(variance() / 2) };
  const value = Math.round((10 + level * 3) * rarity.multiplier * (0.7 + randomInt(0, 61) / 100));
  return { name, slot, rarity: rarity.name, attack: stats.attack, defence: stats.defence, value, level };
}

/**
 * Roll a batch of items, sorted best-rarity-first for presentation.
 * @param {number} count - Number of items to roll.
 * @param {{level?: number}} [options] - Shared options.
 * @returns {Array<ReturnType<typeof generateLoot>>} Items sorted by rarity weight ascending.
 */
function rollBatch(count, options = {}) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be a positive integer');
  const rank = (item) => RARITIES.findIndex((r) => r.name === item.rarity);
  return Array.from({ length: count }, () => generateLoot(options)).sort((a, b) => rank(a) - rank(b));
}

/**
 * Demo entry point printed when run directly with Node.js.
 * @returns {void}
 */
function main() {
  console.log('=== Dungeon loot rolls (rarity colours) ===');
  for (const item of rollBatch(10, { level: 12 })) {
    const tier = RARITIES.find((r) => r.name === item.rarity);
    console.log(
      `${tier.colour}[${item.rarity}]${RESET} ${item.name} (${item.slot}, lvl ${item.level}) `
      + `ATK ${item.attack} DEF ${item.defence} worth ${item.value}gp`,
    );
  }
  console.log('\nDrop weights: ' + RARITIES.map((r) => `${r.name} ${r.weight}`).join(', '));
}

if (require.main === module) main();

module.exports = { RARITIES, NAME_PARTS, rollRarity, generateLoot, rollBatch };
