import type { Lang } from './types';

/**
 * Tour sites write their schedule in Russian ("Сб, Вс — выезд 07:00").
 * Translate the common words for the Kazakh and English UI; anything unknown stays as written.
 */
const PHRASES: Record<Exclude<Lang, 'ru'>, [string, string][]> = {
  kk: [
    ['Индивидуальный поход с гидом', 'Гидпен жеке жорық'],
    ['Ближайший тур весной', 'Келесі тур көктемде'],
    ['время по запросу', 'уақыты сұраныс бойынша'],
    ['Май–сентябрь, по субботам', 'Мамыр–қыркүйек, сенбі сайын'],
    ['Июль–август', 'Шілде–тамыз'],
    ['Зимний сезон', 'Қысқы маусым'],
    ['По расписанию', 'Кесте бойынша'],
    ['нет набора', 'Топ әлі жиналмаған'],
    ['Ежедневно', 'Күн сайын'],
    ['старт в', 'басталуы'],
    ['старт', 'басталуы'],
    ['выезд', 'жолға шығу'],
    [' и ', ' және '],
  ],
  en: [
    ['Индивидуальный поход с гидом', 'Private hike with a guide'],
    ['Ближайший тур весной', 'Next tour in spring'],
    ['время по запросу', 'time on request'],
    ['Май–сентябрь, по субботам', 'May–September, Saturdays'],
    ['Июль–август', 'July–August'],
    ['Зимний сезон', 'Winter season'],
    ['По расписанию', 'On schedule'],
    ['нет набора', 'No group yet'],
    ['Ежедневно', 'Daily'],
    ['старт в', 'starts at'],
    ['старт', 'starts'],
    ['выезд', 'departs'],
    [' и ', ' and '],
  ],
};

const DAYS: Record<Exclude<Lang, 'ru'>, Record<string, string>> = {
  kk: { Пн: 'Дс', Вт: 'Сс', Ср: 'Ср', Чт: 'Бс', Пт: 'Жм', Сб: 'Сн', Вс: 'Жс' },
  en: { Пн: 'Mon', Вт: 'Tue', Ср: 'Wed', Чт: 'Thu', Пт: 'Fri', Сб: 'Sat', Вс: 'Sun' },
};

export function localizeSchedule(text: string, lang: Lang): string {
  if (lang === 'ru') return text;
  let out = text;
  for (const [ru, other] of PHRASES[lang]) out = out.split(ru).join(other);
  out = out.replace(/(^|[\s,(])(Пн|Вт|Ср|Чт|Пт|Сб|Вс)(?=$|[\s,).—-])/g, (_, pre: string, day: string) => pre + DAYS[lang][day]);
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Shop opening hours from the rental sites ("ежедневно с 08:00 до 19:00", "круглосуточно") in the UI language. */
export function localizeHours(text: string, lang: Lang): string {
  const t = text.trim().toLowerCase();
  if (t === 'круглосуточно') return { kk: 'Тәулік бойы', ru: 'Круглосуточно', en: 'Open 24/7' }[lang];
  const m = t.match(/ежедневно\s+(?:с\s+)?(\d{1,2}:\d{2})\s*(?:до|–|-|—)\s*(\d{1,2}:\d{2})/);
  if (m) return `${{ kk: 'Күн сайын', ru: 'Ежедневно', en: 'Daily' }[lang]} ${m[1]}–${m[2]}`;
  return text;
}

/**
 * Tour length as the operator wrote it ("3 дня / 2 ночи", "12 ч.", "День", "1 день · 3 локации")
 * rebuilt in the UI language from its numbers; the Russian description after "·" is dropped.
 */
export function localizeDuration(text: string, lang: Lang): string {
  if (lang === 'ru') return text;
  const days = text.match(/(\d+)\s*(?:экскурсионных\s+)?(?:день|дня|дней)/i)?.[1] ?? (/^день/i.test(text.trim()) ? '1' : null);
  const nights = text.match(/(\d+)\s*(?:ночь|ночи|ночей)/i)?.[1] ?? null;
  const hours = text.match(/(\d+(?:\s*[-–]\s*\d+)?)\s*(?:часов|часа|час|ч\.)/i)?.[1]?.replace(/\s*[-–]\s*/, '–') ?? null;
  const km = text.match(/(\d+)\s*км/i)?.[1] ?? null;
  if (!days && !nights && !hours) return text;
  const en = lang === 'en';
  const parts: string[] = [];
  if (days) parts.push(en ? `${days} day${days === '1' ? '' : 's'}` : `${days} күн`);
  if (nights) parts.push(en ? `${nights} night${nights === '1' ? '' : 's'}` : `${nights} түн`);
  let out = parts.join(' / ');
  if (hours) out = out ? `${out}, ${hours} ${en ? 'h' : 'сағ'}` : `${hours} ${en ? 'h' : 'сағат'}`;
  if (km) out += `, ${km} ${en ? "km" : "км"}`;
  return out;
}
