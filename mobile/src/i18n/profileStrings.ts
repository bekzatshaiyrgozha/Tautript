// Texts for the profile screen. Spread into each language in strings.ts; every key must exist in all three languages.

export const PROFILE_KK = {
  'profile.photoTitle': 'Профиль суреті',
  'profile.photoPick': 'Галереядан таңдау',
  'profile.cancel': 'Бас тарту',

  'profile.statSaved': 'Сақталған турлар',
  'profile.statPacked': 'Рюкзакқа жиналды',
  'profile.statTours': 'Тур бағыттары',

  'profile.savedTitle': 'Сақталған турлар',
  'profile.seeAll': 'Барлығы',
  'profile.savedEmptyTitle': 'Әзірге сақталған тур жоқ',
  'profile.savedEmptyText': 'Ұнаған турдың ♡ белгісін басыңыз — ол осында көрінеді.',
  'profile.browseTours': 'Турларды қарау',

  'profile.prefsTitle': 'Менің қызығушылықтарым',

  'profile.settings': 'Баптаулар',
  'profile.checklist': 'Рюкзак чек-листі',
  'profile.checklistValue': '{n} дайын',
  'profile.about': 'TauTrip туралы',
  'profile.aboutLead':
    'TauTrip — Алматы маңындағы тау турлары мен жабдық жалдау бір қосымшада. Турды таңдап, рюкзакты жинап, тауға аттаныңыз!',
  'profile.featTours': 'Турларды бағасы мен күні бойынша салыстыру',
  'profile.featGear': 'Жорыққа керек жабдықты жалға алу',
  'profile.featChecklist': 'Рюкзак чек-листі және таңдаулылар',
  'profile.team': 'Команда',
  'profile.credits': 'Фото авторлары',
  'credits.lead': 'Суреттер — Wikimedia Commons-тан еркін лицензиямен алынған нақты фотолар. Авторын басып, түпнұсқасын ашыңыз.',
  'credits.places': 'Жерлер',
  'credits.gear': 'Жабдық',
  'profile.version': 'Нұсқа {v}',

  'profile.logoutTitle': 'Аккаунттан шығасыз ба?',
  'profile.logoutText': 'Таңдаулылар мен чек-лист осы құрылғыда сақталып қалады.',
};

type K = keyof typeof PROFILE_KK;

export const PROFILE_RU: Record<K, string> = {
  'profile.photoTitle': 'Фото профиля',
  'profile.photoPick': 'Выбрать из галереи',
  'profile.cancel': 'Отмена',

  'profile.statSaved': 'Сохранённые туры',
  'profile.statPacked': 'Собрано в рюкзак',
  'profile.statTours': 'Направления',

  'profile.savedTitle': 'Сохранённые туры',
  'profile.seeAll': 'Все',
  'profile.savedEmptyTitle': 'Пока нет сохранённых туров',
  'profile.savedEmptyText': 'Нажмите ♡ на понравившемся туре — он появится здесь.',
  'profile.browseTours': 'Смотреть туры',

  'profile.prefsTitle': 'Мои интересы',

  'profile.settings': 'Настройки',
  'profile.checklist': 'Чек-лист рюкзака',
  'profile.checklistValue': '{n} готово',
  'profile.about': 'О TauTrip',
  'profile.aboutLead':
    'TauTrip — горные туры вокруг Алматы и прокат снаряжения в одном приложении. Выберите тур, соберите рюкзак — и в горы!',
  'profile.featTours': 'Сравнение туров по цене и датам',
  'profile.featGear': 'Прокат снаряжения для похода',
  'profile.featChecklist': 'Чек-лист рюкзака и избранное',
  'profile.team': 'Команда',
  'profile.credits': 'Авторы фото',
  'credits.lead': 'Все фото — реальные снимки с Wikimedia Commons под свободными лицензиями. Нажмите, чтобы открыть оригинал.',
  'credits.places': 'Места',
  'credits.gear': 'Снаряжение',
  'profile.version': 'Версия {v}',

  'profile.logoutTitle': 'Выйти из аккаунта?',
  'profile.logoutText': 'Избранное и чек-лист останутся на этом устройстве.',
};

export const PROFILE_EN: Record<K, string> = {
  'profile.photoTitle': 'Profile photo',
  'profile.photoPick': 'Choose from library',
  'profile.cancel': 'Cancel',

  'profile.statSaved': 'Saved tours',
  'profile.statPacked': 'Items packed',
  'profile.statTours': 'Destinations',

  'profile.savedTitle': 'Saved tours',
  'profile.seeAll': 'See all',
  'profile.savedEmptyTitle': 'No saved tours yet',
  'profile.savedEmptyText': 'Tap ♡ on a tour you like and it will appear here.',
  'profile.browseTours': 'Browse tours',

  'profile.prefsTitle': 'My interests',

  'profile.settings': 'Settings',
  'profile.checklist': 'Packing checklist',
  'profile.checklistValue': '{n} packed',
  'profile.about': 'About TauTrip',
  'profile.aboutLead':
    'TauTrip puts mountain tours around Almaty and gear rental in one app. Pick a tour, pack your backpack and head for the mountains!',
  'profile.featTours': 'Compare tours by price and dates',
  'profile.featGear': 'Rent hiking gear',
  'profile.featChecklist': 'Packing checklist and favorites',
  'profile.team': 'Team',
  'profile.credits': 'Photo credits',
  'credits.lead': 'Every photo is a real picture from Wikimedia Commons under a free licence. Tap one to open the original.',
  'credits.places': 'Places',
  'credits.gear': 'Gear',
  'profile.version': 'Version {v}',

  'profile.logoutTitle': 'Log out of your account?',
  'profile.logoutText': 'Your saved tours and checklist stay on this device.',
};
