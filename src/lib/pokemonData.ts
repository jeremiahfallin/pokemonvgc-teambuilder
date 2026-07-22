// Helper functions for Pokemon naming, normalization, sprite generation, and meta presets.

export interface PokemonInfo {
  id: string;
  name: string;
  types?: string[];
  isMeta?: boolean;
}

export function normalizePokemonId(rawIdOrName: string): string {
  if (!rawIdOrName) return '';
  return rawIdOrName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-');
}

export function getCleanPokemonName(idOrName: string): string {
  const norm = normalizePokemonId(idOrName);
  
  const customNames: Record<string, string> = {
    'tauros-paldea-aqua': 'Paldean Tauros (Aqua)',
    'tauros-paldea-blaze': 'Paldean Tauros (Blaze)',
    'tauros-paldea-combat': 'Paldean Tauros (Combat)',
    'rotom-mow': 'Mow Rotom',
    'rotom-wash': 'Wash Rotom',
    'rotom-heat': 'Heat Rotom',
    'rotom-frost': 'Frost Rotom',
    'rotom-fan': 'Fan Rotom',
    'goodra-hisui': 'Hisuian Goodra',
    'decidueye-hisui': 'Hisuian Decidueye',
    'arcanine-hisui': 'Hisuian Arcanine',
    'zoroark-hisui': 'Hisuian Zoroark',
    'typhlosion-hisui': 'Hisuian Typhlosion',
    'samurott-hisui': 'Hisuian Samurott',
    'sneasel-hisui': 'Hisuian Sneasel',
    'braviary-hisui': 'Hisuian Braviary',
    'sliggoo-hisui': 'Hisuian Sliggoo',
    'raichu-alola': 'Alolan Raichu',
    'ninetales-alola': 'Alolan Ninetales',
    'sandslash-alola': 'Alolan Sandslash',
    'marowak-alola': 'Alolan Marowak',
    'floette-eternal': 'Eternal Flower Floette',
    'urshifu-rapid-strike': 'Urshifu (Rapid Strike)',
    'urshifu-single-strike': 'Urshifu (Single Strike)',
    'ogerpon-hearthflame': 'Ogerpon (Hearthflame)',
    'ogerpon-wellspring': 'Ogerpon (Wellspring)',
    'ogerpon-cornerstone': 'Ogerpon (Cornerstone)',
    'calyrex-ice': 'Calyrex (Ice Rider)',
    'calyrex-shadow': 'Calyrex (Shadow Rider)',
    'flutter-mane': 'Flutter Mane',
    'iron-hands': 'Iron Hands',
    'iron-bundle': 'Iron Bundle',
    'iron-jugulis': 'Iron Jugulis',
    'iron-moth': 'Iron Moth',
    'iron-thorns': 'Iron Thorns',
    'iron-valiant': 'Iron Valiant',
    'iron-leaves': 'Iron Leaves',
    'iron-boulder': 'Iron Boulder',
    'iron-crown': 'Iron Crown',
    'raging-bolt': 'Raging Bolt',
    'gouging-fire': 'Gouging Fire',
    'walking-wake': 'Walking Wake',
    'great-tusk': 'Great Tusk',
    'scream-tail': 'Scream Tail',
    'brute-bonnet': 'Brute Bonnet',
    'sandy-shocks': 'Sandy Shocks',
    'slither-wing': 'Slither Wing',
    'roaring-moon': 'Roaring Moon',
    'ting-lu': 'Ting-Lu',
    'chien-pao': 'Chien-Pao',
    'wo-chien': 'Wo-Chien',
    'chi-yu': 'Chi-Yu',
  };

  if (customNames[norm]) return customNames[norm];

  // Capitalize hyphenated words
  return norm
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getPokemonSpriteUrl(idOrName: string): string {
  const norm = normalizePokemonId(idOrName);
  
  // Showdown dex sprite mapping works very reliably for all forms
  return `https://play.pokemonshowdown.com/sprites/gen5/${norm}.png`;
}

// Popular Meta Pokemon preset list for quick single-click selection
export const POPULAR_META_POKEMON: string[] = [
  'incineroar', 'flutter-mane', 'raging-bolt', 'urshifu-rapid-strike', 'chien-pao',
  'landorus-therian', 'iron-hands', 'ogrepon-wellspring', 'amoonguss', 'archaludon',
  'pelipper', 'whimsicott', 'chandelure', 'goodra-hisui', 'starmie', 'infernape',
  'rotom-mow', 'farigiraf', 'gholdengo', 'tornadus-therian', 'clefairy', 'kingambit',
  'torkoal', 'grimmsnarl', 'dondozo', 'tatsugiri', 'dragapult', 'kyogre', 'calyrex-shadow',
  'calyrex-ice', 'miraidon', 'koraidon', 'lunala', 'zamazenta-crowned', 'gengar',
  'lucario', 'altaria', 'chesnaught', 'greninja', 'manectric', 'serperior', 'salazzle',
  'hippowdon', 'steelix', 'ariados', 'liepard', 'hydrapple', 'mudsdale', 'klefki'
];
