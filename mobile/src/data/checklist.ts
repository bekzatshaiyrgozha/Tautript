import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

import type { StringKey } from '../i18n';
import type { Localized } from '../i18n/types';

export type ChecklistProfile = 'summer' | 'autumn' | 'winter' | 'multiday';
export type ChecklistCategory =
  | 'footwear'
  | 'clothing'
  | 'gear'
  | 'food'
  | 'water'
  | 'safety'
  | 'navigation'
  | 'sun'
  | 'weather'
  | 'winter'
  | 'camp';
export type ChecklistIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type ChecklistItem = {
  /** `${profile}:${base id}` — ticks are saved by this id */
  id: string;
  label: Localized;
  /** Optional small hint under the label */
  note?: Localized;
  /** Shown with a "must-have" tag */
  must?: boolean;
};
export type ChecklistGroup = {
  id: ChecklistCategory;
  titleKey: StringKey;
  /** Shorter title for the filter chip */
  shortKey: StringKey;
  icon: ChecklistIcon;
  /** Badge colour */
  color: string;
  items: ChecklistItem[];
};

export const CHECKLIST_PROFILES: {
  key: ChecklistProfile;
  labelKey: StringKey;
  captionKey: StringKey;
  tipKey: StringKey;
  icon: ChecklistIcon;
  color: string;
}[] = [
  { key: 'summer', labelKey: 'checklist.profile.summer', captionKey: 'checklist.caption.summer', tipKey: 'checklist.tip.summer', icon: 'white-balance-sunny', color: '#E09B00' },
  { key: 'autumn', labelKey: 'checklist.profile.autumn', captionKey: 'checklist.caption.autumn', tipKey: 'checklist.tip.autumn', icon: 'leaf-maple', color: '#D4572A' },
  { key: 'winter', labelKey: 'checklist.profile.winter', captionKey: 'checklist.caption.winter', tipKey: 'checklist.tip.winter', icon: 'snowflake', color: '#3A7CA5' },
  { key: 'multiday', labelKey: 'checklist.profile.multiday', captionKey: 'checklist.caption.multiday', tipKey: 'checklist.tip.multiday', icon: 'hiking', color: '#3C7A6B' },
];

/** Category order, titles, icons and badge colours. */
export const CHECKLIST_CATEGORIES: Record<ChecklistCategory, Omit<ChecklistGroup, 'id' | 'items'>> = {
  footwear: { titleKey: 'checklist.cat.footwear', shortKey: 'checklist.cat.footwear', icon: 'shoe-sneaker', color: '#8A5A2B' },
  clothing: { titleKey: 'checklist.cat.clothing', shortKey: 'checklist.cat.clothing', icon: 'tshirt-crew', color: '#3B6FB6' },
  gear: { titleKey: 'checklist.cat.gear', shortKey: 'checklist.cat.gear', icon: 'bag-personal', color: '#3C7A6B' },
  food: { titleKey: 'checklist.cat.food', shortKey: 'checklist.cat.food', icon: 'food-apple', color: '#D4572A' },
  water: { titleKey: 'checklist.cat.water', shortKey: 'checklist.cat.water', icon: 'water', color: '#1E88B5' },
  safety: { titleKey: 'checklist.cat.safety', shortKey: 'checklist.chip.safety', icon: 'medical-bag', color: '#C62828' },
  navigation: { titleKey: 'checklist.cat.navigation', shortKey: 'checklist.chip.navigation', icon: 'map-marker-radius', color: '#6B4FB3' },
  sun: { titleKey: 'checklist.cat.sun', shortKey: 'checklist.cat.sun', icon: 'white-balance-sunny', color: '#D08C00' },
  weather: { titleKey: 'checklist.cat.weather', shortKey: 'checklist.cat.weather', icon: 'weather-pouring', color: '#4A6680' },
  winter: { titleKey: 'checklist.cat.winter', shortKey: 'checklist.cat.winter', icon: 'snowflake', color: '#3A7CA5' },
  camp: { titleKey: 'checklist.cat.camp', shortKey: 'checklist.cat.camp', icon: 'campfire', color: '#5E7D2E' },
};
const ORDER = Object.keys(CHECKLIST_CATEGORIES) as ChecklistCategory[];

type Def = {
  id: string;
  cat: ChecklistCategory;
  for: readonly ChecklistProfile[];
  label: Localized;
  note?: Localized;
  must?: boolean;
};

const L = (kk: string, ru: string, en: string): Localized => ({ kk, ru, en });

const ALL = ['summer', 'autumn', 'winter', 'multiday'] as const;
const DAY = ['summer', 'autumn', 'winter'] as const;
const WARM = ['summer', 'autumn', 'multiday'] as const;
const SUMMER = ['summer'] as const;
const AUTUMN = ['autumn'] as const;
const WINTER = ['winter'] as const;
const MULTI = ['multiday'] as const;
const COLD = ['autumn', 'winter'] as const;
const SUMMER_MULTI = ['summer', 'multiday'] as const;
const AUTUMN_MULTI = ['autumn', 'multiday'] as const;
const SUMMER_AUTUMN = ['summer', 'autumn'] as const;

// A base id may repeat for profiles that don't overlap: the saved id is prefixed with the profile anyway.
const ITEMS: Def[] = [
  // Footwear
  {
    id: 'boots', cat: 'footwear', for: WARM, must: true,
    label: L('Трекинг бәтеңкесі', 'Трекинговые ботинки', 'Trekking boots'),
    note: L('Киіліп үйренген, табаны тайғанамайтын', 'Разношенные, с цепкой подошвой', 'Broken in, with a grippy sole'),
  },
  {
    id: 'winterBoots', cat: 'footwear', for: WINTER, must: true,
    label: L('Жылы, су өткізбейтін бәтеңке', 'Тёплые непромокаемые ботинки', 'Insulated waterproof boots'),
  },
  {
    id: 'socks', cat: 'footwear', for: WARM,
    label: L('Қосалқы трекинг шұлығы', 'Запасные треккинговые носки', 'Spare trekking socks'),
    note: L('Жүн не синтетика, мақта емес', 'Шерсть или синтетика, не хлопок', 'Wool or synthetic, not cotton'),
  },
  {
    id: 'socks', cat: 'footwear', for: WINTER,
    label: L('Қалың жүн шұлық, 2 жұп', 'Толстые шерстяные носки, 2 пары', 'Thick wool socks, 2 pairs'),
  },
  {
    id: 'gaiters', cat: 'footwear', for: WINTER,
    label: L('Гетр (бахилалар)', 'Гамаши (гетры)', 'Gaiters'),
    note: L('Бәтеңкеге қар кірмеуі үшін', 'Чтобы снег не попадал в ботинки', 'Keep the snow out of your boots'),
  },
  {
    id: 'campShoes', cat: 'footwear', for: MULTI,
    label: L('Лагерьге жеңіл аяқ киім не сандал', 'Лёгкая обувь для лагеря или сандалии', 'Light camp shoes or sandals'),
    note: L('Өзеннен өткенде де керек', 'Пригодятся и для переправ', 'Handy for river crossings too'),
  },

  // Clothing
  {
    id: 'tshirt', cat: 'clothing', for: SUMMER_MULTI,
    label: L('Тез кебетін синтетикалық футболка', 'Быстросохнущая синтетическая футболка', 'Quick-dry synthetic T-shirt'),
  },
  {
    id: 'thermal', cat: 'clothing', for: COLD,
    label: L('Термо іш киім', 'Термобельё', 'Thermal base layer'),
  },
  {
    id: 'fleece', cat: 'clothing', for: COLD,
    label: L('Флис күртеше', 'Флисовая кофта', 'Fleece jacket'),
  },
  {
    id: 'fleece', cat: 'clothing', for: SUMMER_MULTI,
    label: L('Флис күртеше', 'Флисовая кофта', 'Fleece jacket'),
    note: L('Шілдеде де 2500 м биіктікте салқын', 'Даже в июле на 2500 м прохладно', 'Even in July it’s chilly at 2,500 m'),
  },
  {
    id: 'down', cat: 'clothing', for: MULTI,
    label: L('Жеңіл мамық күртеше', 'Лёгкий пуховик', 'Light down jacket'),
    note: L('Түнде лагерьде 0 °C-қа дейін салқындайды', 'Ночью в лагере бывает около 0 °C', 'Nights at camp can drop to 0 °C'),
  },
  {
    id: 'down', cat: 'clothing', for: WINTER, must: true,
    label: L('Мамық не жылы күртеше', 'Пуховка или утеплённая куртка', 'Down or insulated jacket'),
  },
  {
    id: 'rain', cat: 'clothing', for: WARM, must: true,
    label: L('Жаңбырдан қорғайтын күртеше', 'Дождевик или мембранная куртка', 'Rain jacket or shell'),
    note: L('Түстен кейін жаңбыр жиі жауады', 'После обеда часто бывают дожди', 'Afternoon showers are common'),
  },
  {
    id: 'pants', cat: 'clothing', for: WARM,
    label: L('Трекинг шалбары', 'Треккинговые штаны', 'Trekking pants'),
    note: L('Джинсы емес — су болса ауырлап кетеді', 'Не джинсы — промокнув, тяжелеют', 'Not jeans — heavy and cold when wet'),
  },
  {
    id: 'pants', cat: 'clothing', for: WINTER,
    label: L('Жылы, су өткізбейтін шалбар', 'Утеплённые непромокаемые штаны', 'Insulated waterproof pants'),
  },
  {
    id: 'gloves', cat: 'clothing', for: AUTUMN_MULTI,
    label: L('Жылы бас киім және қолғап', 'Шапка и перчатки', 'Warm hat and gloves'),
  },
  {
    id: 'gloves', cat: 'clothing', for: WINTER,
    label: L('Жылы бас киім мен қолғап + қосалқы жұп', 'Шапка, перчатки + запасная пара', 'Warm hat, gloves + a spare pair'),
  },
  {
    id: 'buff', cat: 'clothing', for: ALL,
    label: L('Бафф (мойын орамал)', 'Бафф', 'Buff / neck gaiter'),
  },
  {
    id: 'spareShirt', cat: 'clothing', for: COLD,
    label: L('Ауыстыратын құрғақ футболка', 'Сухая сменная футболка', 'Dry spare T-shirt'),
    note: L('Шыңда не қайтар жолда ауыстырып кию үшін', 'Переодеться на вершине или в дороге домой', 'Change into it at the top or for the ride home'),
  },

  // Gear
  {
    id: 'backpack', cat: 'gear', for: DAY,
    label: L('Рюкзак 20–30 л', 'Рюкзак 20–30 л', 'Backpack, 20–30 L'),
  },
  {
    id: 'backpack', cat: 'gear', for: MULTI, must: true,
    label: L('Рюкзак 50–70 л', 'Рюкзак 50–70 л', 'Backpack, 50–70 L'),
    note: L('Жаңбыр қаптамасымен', 'С накидкой от дождя', 'With a rain cover'),
  },
  {
    id: 'poles', cat: 'gear', for: WARM,
    label: L('Трекинг таяқтары', 'Треккинговые палки', 'Trekking poles'),
    note: L('Төмен түскенде тізені аялайды', 'Берегут колени на спуске', 'Save your knees on the way down'),
  },
  {
    id: 'poles', cat: 'gear', for: WINTER,
    label: L('Трекинг таяқтары', 'Треккинговые палки', 'Trekking poles'),
    note: L('Қарға арналған шеңберімен', 'Со снежными кольцами', 'With snow baskets'),
  },
  {
    id: 'headlamp', cat: 'gear', for: DAY, must: true,
    label: L('Бас шамы', 'Налобный фонарь', 'Headlamp'),
    note: L('Бір күндік жорықта да керек — тауда қараңғы тез түседі', 'Даже на однодневку — в горах быстро темнеет', 'Even on day hikes — it gets dark fast'),
  },
  {
    id: 'headlamp', cat: 'gear', for: MULTI, must: true,
    label: L('Бас шамы + қосалқы батарея', 'Налобный фонарь + запасные батарейки', 'Headlamp + spare batteries'),
  },
  {
    id: 'knife', cat: 'gear', for: MULTI,
    label: L('Бүктемелі пышақ не мультитул', 'Складной нож или мультитул', 'Pocket knife or multitool'),
  },
  {
    id: 'trash', cat: 'gear', for: ALL,
    label: L('Қоқыс қапшығы', 'Пакет для мусора', 'Trash bag'),
    note: L('Әкелгеннің бәрін қайта алып кетіңіз', 'Всё, что принесли, уносим с собой', 'Carry out everything you bring in'),
  },

  // Food
  {
    id: 'lunch', cat: 'food', for: SUMMER_AUTUMN,
    label: L('Түскі ас: сэндвич, лаваш', 'Обед: бутерброды, лаваш', 'Lunch: sandwiches or wraps'),
  },
  {
    id: 'lunch', cat: 'food', for: WINTER,
    label: L('Тамақ термосында ыстық ас', 'Горячий обед в пищевом термосе', 'Hot lunch in a food flask'),
  },
  {
    id: 'meals', cat: 'food', for: MULTI, must: true,
    label: L('Әр күнге тамақ (+1 қосалқы)', 'Еда на каждый день (+1 запасной)', 'Meals for each day (+1 spare)'),
    note: L('Қарақұмық, сұлы ботқасы, сублимат, шай', 'Гречка, овсянка, сублиматы, чай', 'Buckwheat, oatmeal, freeze-dried meals, tea'),
  },
  {
    id: 'snacks', cat: 'food', for: ALL,
    label: L('Жаңғақ, кептірілген жеміс, шоколад', 'Орехи, сухофрукты, шоколад', 'Nuts, dried fruit, chocolate'),
    note: L('Әр сағат сайын аздап жеңіз', 'Понемногу каждый час', 'A little every hour'),
  },
  {
    id: 'bars', cat: 'food', for: DAY,
    label: L('Энергетикалық батончиктер', 'Энергетические батончики', 'Energy bars'),
  },
  {
    id: 'fruit', cat: 'food', for: SUMMER_AUTUMN,
    label: L('Алма не басқа жеміс', 'Яблоки или другие фрукты', 'Apples or other fruit'),
    note: L('Алматы апорты — классика', 'Алматинский апорт — классика', 'An Almaty aport is a classic'),
  },

  // Water
  {
    id: 'water', cat: 'water', for: SUMMER, must: true,
    label: L('Су, 2 л', 'Вода, 2 л', 'Water, 2 L'),
    note: L('Жолда бұлақ болмауы мүмкін', 'Родников на тропе может не быть', 'Don’t count on springs along the trail'),
  },
  {
    id: 'water', cat: 'water', for: AUTUMN, must: true,
    label: L('Су, 1,5 л', 'Вода, 1,5 л', 'Water, 1.5 L'),
  },
  {
    id: 'water', cat: 'water', for: WINTER, must: true,
    label: L('Су, 1 л', 'Вода, 1 л', 'Water, 1 L'),
    note: L('Қатып қалмас үшін рюкзактың ішіне салыңыз', 'Чтобы не замёрзла — держите внутри рюкзака', 'Keep it inside the pack so it doesn’t freeze'),
  },
  {
    id: 'water', cat: 'water', for: MULTI, must: true,
    label: L('Су құтылары, барлығы 2 л', 'Бутылки для воды, всего 2 л', 'Water bottles, 2 L in total'),
  },
  {
    id: 'filter', cat: 'water', for: MULTI,
    label: L('Су сүзгісі не залалсыздандыру таблеткалары', 'Фильтр или таблетки для очистки воды', 'Water filter or purifying tablets'),
    note: L('Өзен суы мөлдір болғанымен, әрдайым таза емес', 'Ручьи чистые на вид, но не всегда безопасны', 'Streams look clean but aren’t always safe'),
  },
  {
    id: 'tea', cat: 'water', for: COLD,
    label: L('Ыстық шай салынған термос', 'Термос с горячим чаем', 'Thermos with hot tea'),
  },
  {
    id: 'electrolytes', cat: 'water', for: SUMMER,
    label: L('Электролит (ұнтақ не таблетка)', 'Электролиты (порошок или таблетки)', 'Electrolyte sachets or tablets'),
    note: L('Ыстықта көмектеседі', 'Помогают в жару', 'Helps in the heat'),
  },

  // Safety & first aid
  {
    id: 'aid', cat: 'safety', for: ALL, must: true,
    label: L('Алғашқы көмек қобдишасы және жеке дәрілер', 'Аптечка и личные лекарства', 'First-aid kit + personal meds'),
    note: L('Бинт, антисептик, ауырсынуды басатын және аллергияға қарсы дәрі', 'Бинт, антисептик, обезболивающее, антигистаминное', 'Bandage, antiseptic, painkillers, antihistamine'),
  },
  {
    id: 'blister', cat: 'safety', for: ALL,
    label: L('Күлдіреуікке арналған пластырь', 'Пластырь от мозолей', 'Blister plasters'),
  },
  {
    id: 'whistle', cat: 'safety', for: ALL,
    label: L('Ысқырық', 'Свисток', 'Whistle'),
    note: L('Адасып қалсаңыз, белгі беру үшін', 'Чтобы подать сигнал, если заблудитесь', 'To signal for help if you get lost'),
  },
  {
    id: 'foil', cat: 'safety', for: DAY,
    label: L('Құтқару термокөрпесі (фольга)', 'Спасательное термоодеяло', 'Emergency foil blanket'),
  },
  {
    id: 'sun', cat: 'safety', for: MULTI,
    label: L('Күн кремі SPF 50 және көзілдірік', 'Крем SPF 50 и солнцезащитные очки', 'Sunscreen SPF 50 + sunglasses'),
  },
  {
    id: 'forecast', cat: 'safety', for: ALL,
    label: L('Таудағы ауа райы болжамын тексеру', 'Проверить прогноз погоды в горах', 'Check the mountain forecast'),
  },
  {
    id: 'avalanche', cat: 'safety', for: WINTER,
    label: L('Қар көшкіні қаупін тексеру', 'Узнать о лавинной опасности', 'Check the avalanche danger'),
    note: L('Қалың қар жауғаннан кейін соқпақтан шықпаңыз', 'После снегопада не сходите с тропы', 'Stay on the trail after heavy snowfall'),
  },
  {
    id: 'tell', cat: 'safety', for: ALL,
    label: L('Маршрут пен қайту уақытын жақындарға айту', 'Сообщить близким маршрут и время возвращения', 'Tell someone your route and return time'),
  },
  {
    id: 'rescue', cat: 'safety', for: ALL,
    label: L('Құтқарушылар нөмірі сақталды: 112', 'Номер спасателей сохранён: 112', 'Rescue number saved: 112'),
  },

  // Navigation & documents
  {
    id: 'idCard', cat: 'navigation', for: ALL, must: true,
    label: L('Жеке куәлік не төлқұжат', 'Удостоверение личности или паспорт', 'ID card or passport'),
    note: L('Ұлттық парк бекетінде сұрауы мүмкін', 'Могут спросить на КПП нацпарка', 'May be checked at the national park checkpoint'),
  },
  {
    id: 'cash', cat: 'navigation', for: ALL,
    label: L('Қолма-қол ақша және банк картасы', 'Наличные и банковская карта', 'Cash and a bank card'),
    note: L('Эко-алым үшін, мысалы Медеудегі эко-бекетте', 'На экосбор, например на экопосту у Медеу', 'For the eco-fee, e.g. at the Medeu eco-post'),
  },
  {
    id: 'powerbank', cat: 'navigation', for: ALL, must: true,
    label: L('Зарядталған телефон және пауэрбанк', 'Заряженный телефон и пауэрбанк', 'Charged phone and power bank'),
    note: L('Шатқалдарда байланыс үзілуі мүмкін', 'В ущельях связь может пропадать', 'Signal can drop out in the gorges'),
  },
  {
    id: 'offlineMap', cat: 'navigation', for: ALL,
    label: L('Офлайн карта жүктелді (maps.me / 2GIS)', 'Офлайн-карта скачана (maps.me / 2GIS)', 'Offline map downloaded (maps.me / 2GIS)'),
    note: L('Маршрутты үйде Wi‑Fi арқылы жүктеп алыңыз', 'Скачайте маршрут дома по Wi‑Fi', 'Download the route at home on Wi‑Fi'),
  },
  {
    id: 'ride', cat: 'navigation', for: DAY,
    label: L('Қалаға қайту жолы (автобус, такси)', 'Дорога обратно (автобус, такси)', 'Way back to the city (bus or taxi)'),
    note: L('Кешке қарай такси табу қиын', 'Вечером такси у троп поймать сложно', 'Taxis are hard to find at trailheads after dark'),
  },

  // Summer extras: sun & ticks
  {
    id: 'sunscreen', cat: 'sun', for: SUMMER, must: true,
    label: L('Күннен қорғайтын крем SPF 50', 'Солнцезащитный крем SPF 50', 'Sunscreen SPF 50'),
    note: L('Биікте ультракүлгін сәуле әлдеқайда күшті', 'В горах ультрафиолет намного сильнее', 'UV is much stronger up high'),
  },
  {
    id: 'sunglasses', cat: 'sun', for: SUMMER,
    label: L('Күннен қорғайтын көзілдірік (UV400)', 'Солнцезащитные очки (UV400)', 'Sunglasses (UV400)'),
  },
  {
    id: 'cap', cat: 'sun', for: SUMMER,
    label: L('Кепка не панама', 'Кепка или панама', 'Cap or sun hat'),
  },
  {
    id: 'ticks', cat: 'sun', for: SUMMER,
    label: L('Кенеге қарсы спрей', 'Средство от клещей', 'Tick repellent'),
    note: L('Жорықтан кейін денеңізде кене жоқ па, тексеріңіз', 'После похода осмотрите себя', 'Check yourself for ticks after the hike'),
  },

  // Autumn extras: rain & sun
  {
    id: 'rainCover', cat: 'weather', for: AUTUMN,
    label: L('Рюкзакқа жаңбыр қаптамасы', 'Чехол от дождя на рюкзак', 'Rain cover for your pack'),
  },
  {
    id: 'dryBag', cat: 'weather', for: AUTUMN,
    label: L('Телефон мен құжатқа зип-пакет', 'Зип-пакеты для телефона и документов', 'Zip bags for phone and documents'),
  },
  {
    id: 'sunglasses', cat: 'weather', for: AUTUMN,
    label: L('Күннен қорғайтын көзілдірік', 'Солнцезащитные очки', 'Sunglasses'),
    note: L('Шыңдардағы алғашқы қар көзді қарықтырады', 'Первый снег на вершинах сильно слепит', 'Early snow on the peaks is dazzling'),
  },
  {
    id: 'sunscreen', cat: 'weather', for: AUTUMN,
    label: L('Күннен қорғайтын крем SPF 30+', 'Солнцезащитный крем SPF 30+', 'Sunscreen SPF 30+'),
  },

  // Winter extras
  {
    id: 'crampons', cat: 'winter', for: WINTER, must: true,
    label: L('Мұз кошкалары не микрошиптер', 'Ледоступы или кошки', 'Microspikes or crampons'),
    note: L('Көкжайлау мен Фурманов соқпақтары мұзданады', 'Тропы на Кок-Жайляу и Фурманова обледеневают', 'Trails to Kok-Zhailau and Furmanov peak get icy'),
  },
  {
    id: 'goggles', cat: 'winter', for: WINTER,
    label: L('Шаңғы маскасы не қара көзілдірік', 'Маска или тёмные очки', 'Goggles or dark sunglasses'),
    note: L('Қарға шағылысқан күн көзді күйдіреді', 'Снег сильно отражает солнце', 'Snow glare can burn your eyes'),
  },
  {
    id: 'handWarmers', cat: 'winter', for: WINTER,
    label: L('Қол жылытқыш', 'Химические грелки', 'Hand warmers'),
  },
  {
    id: 'sunscreen', cat: 'winter', for: WINTER,
    label: L('Күннен қорғайтын крем SPF 50', 'Солнцезащитный крем SPF 50', 'Sunscreen SPF 50'),
    note: L('Қар ультракүлгін сәуленің 80%-ына дейін шағылыстырады', 'Снег отражает до 80% ультрафиолета', 'Snow reflects up to 80% of UV'),
  },

  // Multi-day extras: camp & kitchen
  {
    id: 'tent', cat: 'camp', for: MULTI, must: true,
    label: L('Шатыр', 'Палатка', 'Tent'),
    note: L('«Жабдық» бөлімінде жалға алуға болады', 'Можно взять в прокат — раздел «Снаряжение»', 'Can be rented — see the Equipment tab'),
  },
  {
    id: 'sleepingBag', cat: 'camp', for: MULTI, must: true,
    label: L('Ұйықтайтын қап (комфорт 0 °C не төмен)', 'Спальник (комфорт 0 °C и ниже)', 'Sleeping bag (comfort 0 °C or lower)'),
  },
  {
    id: 'mat', cat: 'camp', for: MULTI,
    label: L('Төсеніш (каремат)', 'Коврик (каремат)', 'Sleeping mat'),
  },
  {
    id: 'stove', cat: 'camp', for: MULTI,
    label: L('Газ жанарғысы, баллон және оттық', 'Горелка, газовый баллон и зажигалка', 'Stove, gas canister and lighter'),
  },
  {
    id: 'pot', cat: 'camp', for: MULTI,
    label: L('Қазанша, кесе және қасық', 'Котелок, кружка и ложка', 'Pot, mug and spoon'),
  },
  {
    id: 'sleepClothes', cat: 'camp', for: MULTI,
    label: L('Түнге арналған құрғақ киім мен шұлық', 'Сухая одежда и носки для сна', 'Dry clothes and socks for sleeping'),
  },
  {
    id: 'hygiene', cat: 'camp', for: MULTI,
    label: L('Тіс щеткасы, ылғал майлық, дәретхана қағазы', 'Зубная щётка, влажные салфетки, туалетная бумага', 'Toothbrush, wet wipes, toilet paper'),
  },
];

/** Checklist by hike type, grouped by category. Item ids carry the profile, so ticks are saved per profile. */
export function checklistFor(profile: ChecklistProfile): ChecklistGroup[] {
  return ORDER.map((cat) => ({
    id: cat,
    ...CHECKLIST_CATEGORIES[cat],
    items: ITEMS.filter((d) => d.cat === cat && d.for.includes(profile)).map((d) => ({
      id: `${profile}:${d.id}`,
      label: d.label,
      note: d.note,
      must: d.must,
    })),
  })).filter((g) => g.items.length > 0);
}

/** Which checklist suits a tour. Pass `maxDays` to pick the tent checklist for multi-day treks. */
export function profileForSeasons(seasons: string[], maxDays?: number): ChecklistProfile {
  if (maxDays !== undefined && maxDays > 1) return 'multiday';
  if (seasons.includes('winter') && seasons.length === 1) return 'winter';
  if (seasons.includes('autumn') && !seasons.includes('summer')) return 'autumn';
  return 'summer';
}
