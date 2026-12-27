// Texts for the Favorites screen (saved tours and companies). Spread into each language in strings.ts;
// every key must exist in all three languages. Keys that already live in strings.ts / toursStrings.ts
// (fav.title, fav.tours, fav.add…) are not repeated here.

export const FAVORITES_KK = {
  'fav.companies': 'Компаниялар',
  'fav.searchTours': 'Тур немесе компания',
  'fav.searchCompanies': 'Компания атауы',
  'fav.sortTours': 'Тур саны',
  'fav.emptyToursTitle': 'Сақталған тур жоқ',
  'fav.emptyCompaniesTitle': 'Сақталған компания жоқ',
  'fav.emptyCompanies': 'Тур бетіндегі компанияның ♡ белгісін басыңыз немесе төмендегі ұсыныстардан таңдаңыз.',
  'fav.browseTours': 'Турларды қарау',
  'fav.noMatch': 'Ештеңе табылмады',
  'fav.noMatchText': 'Басқа сөзбен іздеп көріңіз немесе сүзгіні тазартыңыз.',
  'fav.tourCount': '{count} тур',
  'fav.companyTours': 'Турларын көру',
  'fav.site': 'Сайт',
  'fav.maybe': 'Сізді қызықтыруы мүмкін',
  'fav.maybeTours': 'Көп компания ұсынатын турлар',
  'fav.maybeCompanies': 'Алматыдан тур ұйымдастыратын компаниялар',
  'fav.companyAdd': 'Компанияны таңдаулыларға қосу',
  'fav.companyRemove': 'Компанияны таңдаулылардан алып тастау',
};

type K = keyof typeof FAVORITES_KK;

export const FAVORITES_RU: Record<K, string> = {
  'fav.companies': 'Компании',
  'fav.searchTours': 'Тур или компания',
  'fav.searchCompanies': 'Название компании',
  'fav.sortTours': 'Больше туров',
  'fav.emptyToursTitle': 'Нет сохранённых туров',
  'fav.emptyCompaniesTitle': 'Нет сохранённых компаний',
  'fav.emptyCompanies': 'Нажмите ♡ у компании на странице тура или выберите из подборки ниже.',
  'fav.browseTours': 'Смотреть туры',
  'fav.noMatch': 'Ничего не найдено',
  'fav.noMatchText': 'Попробуйте другое слово или сбросьте фильтр.',
  'fav.tourCount': 'Туров: {count}',
  'fav.companyTours': 'Смотреть туры',
  'fav.site': 'Сайт',
  'fav.maybe': 'Вас может заинтересовать',
  'fav.maybeTours': 'Туры, которые предлагают больше всего компаний',
  'fav.maybeCompanies': 'Компании, которые возят туры из Алматы',
  'fav.companyAdd': 'Добавить компанию в избранное',
  'fav.companyRemove': 'Убрать компанию из избранного',
};

export const FAVORITES_EN: Record<K, string> = {
  'fav.companies': 'Companies',
  'fav.searchTours': 'Tour or company',
  'fav.searchCompanies': 'Company name',
  'fav.sortTours': 'Most tours',
  'fav.emptyToursTitle': 'No saved tours yet',
  'fav.emptyCompaniesTitle': 'No saved companies yet',
  'fav.emptyCompanies': 'Tap ♡ next to a company on a tour page, or pick one below.',
  'fav.browseTours': 'Browse tours',
  'fav.noMatch': 'Nothing found',
  'fav.noMatchText': 'Try another word or reset the filter.',
  'fav.tourCount': 'Tours: {count}',
  'fav.companyTours': 'See tours',
  'fav.site': 'Website',
  'fav.maybe': 'You may be interested in',
  'fav.maybeTours': 'Tours offered by the most companies',
  'fav.maybeCompanies': 'Companies running tours from Almaty',
  'fav.companyAdd': 'Save company',
  'fav.companyRemove': 'Remove company from favorites',
};
