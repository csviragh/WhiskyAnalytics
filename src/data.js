import raw from './data/whiskies.json';

export const FLAVORS = [
  'Sulphuric',
  'Woody',
  'Smoky',
  'Spicy',
  'Herbal',
  'Winey',
  'Nutty',
  'Malty',
  'Caramel',
  'Floral',
  'Grassy',
  'Astringent',
  'Leather',
  'Fruity',
  'Honey',
  'Peaty',
];

export const SCORE_ATTRS = [...FLAVORS, 'Alcohol', 'Price', 'Age'];
export const DIST_BOTTLE = ['Price', 'Alcohol'];

if (raw.flavors.join('|') !== FLAVORS.join('|')) {
  throw new Error('Bundled flavor axis order does not match the app');
}

if (!Array.isArray(raw.whiskies) || raw.whiskies.length === 0) {
  throw new Error('No whiskies are bundled');
}

export const whiskies = raw.whiskies;

export function attrValue(whisky, attr) {
  if (attr === 'Alcohol') return whisky.alcohol;
  if (attr === 'Price') return whisky.price;
  if (attr === 'Age') return whisky.age;
  const index = FLAVORS.indexOf(attr);
  if (index < 0) return null;
  return whisky.flavors[index];
}

export function attrDomain(attr) {
  if (attr === 'Alcohol') return [37, 63];
  if (attr === 'Price') return [0, 84];
  if (attr === 'Age') return [0, 28];
  return [0.5, 5.5];
}

export function attrTicks(attr) {
  if (attr === 'Alcohol') return [40, 45, 50, 55, 60];
  if (attr === 'Price') return [0, 20, 40, 60, 80];
  if (attr === 'Age') return [0, 5, 10, 15, 20, 25];
  return [1, 2, 3, 4, 5];
}

export function attrAxisLabel(attr) {
  if (attr === 'Alcohol') return 'Alcohol %';
  if (attr === 'Price') return 'Price';
  if (attr === 'Age') return 'Age (years)';
  return attr;
}
