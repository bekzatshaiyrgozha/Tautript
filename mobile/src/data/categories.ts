import type { StringKey } from '../i18n';
import type { Tour } from './tours';

export type Category = 'all' | 'lakes' | 'gorges' | 'waterfalls' | 'peaks';

/** Kind of place, from its illustration type; `photo` is the place id whose picture shows the category. */
export const CATEGORIES: { key: Category; label: StringKey; photo: string; art: Tour['art'] }[] = [
  { key: 'all', label: 'cat.all', photo: 'hero', art: 'peak' },
  { key: 'lakes', label: 'cat.lakes', photo: 'kolsai', art: 'lakes' },
  { key: 'gorges', label: 'cat.gorges', photo: 'charyn', art: 'gorge' },
  { key: 'waterfalls', label: 'cat.waterfalls', photo: 'butakovka', art: 'waterfall' },
  { key: 'peaks', label: 'cat.peaks', photo: 'kok-zhailau', art: 'peak' },
];

export function categoryOf(tour: Tour): Category {
  switch (tour.art) {
    case 'lake':
    case 'lakes':
      return 'lakes';
    case 'gorge':
      return 'gorges';
    case 'waterfall':
      return 'waterfalls';
    default:
      return 'peaks';
  }
}

/** Lower-case, ё→е, so "Кольсай", "кольсай" and "Көлсай" style queries match more easily. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/[«»"'`’.,]/g, ' ').replace(/\s+/g, ' ').trim();
}
