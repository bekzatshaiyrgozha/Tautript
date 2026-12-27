"""Collect real tour offers from partner websites into one JSON file.

    python scripts/scrape_tours.py                      # writes ../mobile/src/data/offers.json
    python scripts/scrape_tours.py --out offers.json    # anywhere else

Only the standard library is used, so it runs without installing anything.
Every site has its own small parser below; a site that fails is reported and skipped,
the others still go to the file. Each offer keeps the link to the page it came from.
Nothing is made up: title, price, dates and schedule are what the page says. A tour with
a weekly schedule but no calendar dates keeps the schedule as text («Сб, Вс») and no dates.

Sites (from the team research): Azimut Travel, Algri Travel, Monte, plus toor.kz.
  Azimut: weekend tours, New Year 2027 tours and the 2027 tour calendar.
  Algri: the weekend tours table (one row per tour, dates and price).
  Monte: private hikes with a guide (price per person depends on the group size).
  toor.kz: tour catalogue pages (group tours, price per person, days of the week).
Equipment rental prices: Sxodim's list of rental shops in Almaty, plus the price lists
on the shops' own sites (JaiGoi, Skadi) and Monte's rental list → rentals.json next to offers.json.
Not parsed: Sxodim tours (city picker is rendered by JavaScript), Ticketon (bot protection
answers with a queue page), Kan Tengri (no prices on the pages), uvu.kz (transport site,
not a tour operator), Monte's schedule (JavaScript booking widget on alteg.io),
eco-service.kz (catalogue pages contradict each other), suvtours.kz (private tours only),
Advantour (prices in USD), GoTourist's site (TLS error).
"""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

UA = "Mozilla/5.0 (compatible; TauTripBot/0.1; student project)"
TIMEOUT = 25
TODAY = dt.date.today()

MONTHS = {
    "январ": 1, "феврал": 2, "март": 3, "апрел": 4, "ма": 5, "июн": 6,
    "июл": 7, "август": 8, "сентябр": 9, "октябр": 10, "ноябр": 11, "декабр": 12,
}

# Place ids the app knows (PLACES in mobile/src/data/tours.ts) and the words that point to them.
DESTINATIONS = {
    "kolsai": r"кольса|көлса|каинд|кайынд|қайың|kolsa|kaind",
    "charyn": r"чарын|шарын|charyn|долин\w* замков|куртогай|темерлик",
    "bao": r"большое алматинское озеро|большому алматинскому озеру|\bбао\b|mnt\.kz/bao$",
    "turgen": r"тургень|тургенск|медвеж|\bасс?ы\b|иссык(?![-\s]?кул)|issyk(?!-?kul)|assy|кайрак",
    "kok-zhailau": r"кок-жайля|көк-жайла|kok-zhailau|kok-zhajlyau",
    "butakovka": r"бутаков|butakov",
    "altyn-emel": r"алтын.?эмел|алтын.?емел|поющ\w* бархан|altyn-emel",
    "shymbulak": r"шымбулак|чимбулак|чимбулач|медеу|медео|shymbulak|medeu",
    "bogutty": r"богут|bogut",
    "titov": r"озер\w* титова|перевал\w* титова|ozera-titova|pereval-titova",
    "kazachi-ozera": r"казачьи озер|kazachi-ozera",
}


# ---------- helpers ----------


def fetch(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ru"})
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        page = response.read().decode("utf-8", "ignore")
    time.sleep(0.3)  # be gentle with small sites
    return page


def text_of(fragment: str) -> str:
    fragment = re.sub(r"<script.*?</script>|<style.*?</style>", " ", fragment, flags=re.S)
    text = html.unescape(re.sub(r"<[^>]+>", " ", fragment)).replace("\u200b", "").replace("\u2060", "")
    return re.sub(r"\s+", " ", text).strip()


def money(value: str) -> int:
    return int(re.sub(r"\D", "", value))


def month_number(word: str) -> int | None:
    word = word.lower()
    for stem, number in MONTHS.items():
        if word.startswith(stem):
            return number
    return None


def pick_year(month: int, day: int) -> int:
    """Year for a date a page gives without one («21 ноября»).

    This year, unless the same day in the neighbouring year is within ~3 months of today
    (a December page that lists January trips, a January page that lists last December).
    """
    best = None
    for year in (TODAY.year - 1, TODAY.year, TODAY.year + 1):
        try:
            date = dt.date(year, month, day)
        except ValueError:
            continue
        distance = abs((date - TODAY).days)
        if distance <= 92 and (best is None or distance < abs((best - TODAY).days)):
            best = date
    return best.year if best else TODAY.year


def to_dates(month: int, days_text: str, year: int | None = None) -> list[str]:
    """'2, 4, 7' or '3–5, 6–8' (a range = a trip starting on its first day) → ISO dates."""
    dates = []
    for part in re.split(r",\s*", days_text):
        first = re.match(r"\s*(\d{1,2})", part)
        if not first:
            continue
        day = int(first.group(1))
        try:
            dates.append(dt.date(year or pick_year(month, day), month, day).isoformat())
        except ValueError:
            continue
    return dates


def word_dates(text: str) -> list[str]:
    """«21, 22, 28, 29 ноября» or «21-22, 28-29 ноября, 5 декабря» → ISO dates."""
    dates: list[str] = []
    for days_text, month_word in re.findall(r"((?:\d{1,2}(?:\s?[-–]\s?\d{1,2})?\s*,?\s*)+)([А-Яа-я]+)", text):
        month = month_number(month_word)
        if month:
            dates += to_dates(month, days_text)
    return dates


def dotted_dates(text: str) -> list[str]:
    """«22.04, 29.04.2027» or «31.12.2026–02.01.2027» → ISO dates (only days with a known year).

    A day without a year takes the year written after the list («22.04, 29.04.2027»).
    In a range «31.12.2026–02.01.2027» only the first day is a departure.
    """
    text = re.sub(r"(\d{1,2}\.\d{1,2}(?:\.\d{4})?)\s*[–—-]\s*\d{1,2}\.\d{1,2}(?:\.\d{4})?", r"\1", text)
    found = re.findall(r"\b(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\b", text)
    years = [int(y) for _, _, y in found if y]
    dates = []
    for day, month, year in found:
        year = int(year) if year else (years[-1] if years else None)
        if not year:
            continue
        try:
            dates.append(dt.date(year, int(month), int(day)).isoformat())
        except ValueError:
            continue
    return dates


def days_of(label: str | None) -> int:
    """«2 дня / 1 ночь» → 2, «15 часов» → 1, «5 дней, 4 ночи» → 5."""
    found = re.search(r"(\d+)\s*(?:дн|день|дня|дней)", label or "")
    return int(found.group(1)) if found else 1


def destinations_of(*texts: str) -> list[str]:
    joined = " ".join(texts).lower()
    return [key for key, pattern in DESTINATIONS.items() if re.search(pattern, joined)]


def offer(**fields) -> dict:
    fields.setdefault("description", None)
    fields.setdefault("dates", [])
    fields.setdefault("priceKzt", None)
    fields.setdefault("priceNote", None)
    fields.setdefault("meetingPoint", None)
    fields.setdefault("schedule", None)
    fields["checkedAt"] = TODAY.isoformat()
    return fields


# ---------- Azimut Travel ----------

AZIMUT = "https://azimut-travel.kz"


def parse_azimut_weekend() -> list[dict]:
    """Weekend tours page, one <article class="ik-card"> per tour."""
    url = f"{AZIMUT}/tury-vyhodnogo-dnya-iz-almaty"
    page = fetch(url)
    offers = []
    for card in re.findall(r'<article class="ik-card".*?</article>', page, flags=re.S):
        title = text_of(re.search(r"<h3[^>]*>(.*?)</h3>", card, flags=re.S).group(1))
        description = text_of((re.search(r'itemprop="description">(.*?)</p>', card, flags=re.S) or [None, ""])[1])
        where = destinations_of(title, description)
        if not where:
            continue  # Turkestan, the old town walk… are not nature tours
        price = re.search(r'ik-card-price">(.*?)</div>', card, flags=re.S)
        tag = re.search(r'ik-tag">(.*?)</div>', card, flags=re.S)
        anchor = re.search(r'id="([^"]+)"', card)
        days = re.search(r'data-days="(\d+)"', card)

        dates: list[str] = []
        block = re.search(r"(Опубликованные|Запланированные) даты</h4>(.*?)<p class=\"ik-note\"", card, flags=re.S)
        if block:
            for month_word, days_text in re.findall(r"([А-Яа-я]+):\s*</span>\s*([^<]+)", block.group(2)):
                month = month_number(month_word)
                if month:
                    dates += to_dates(month, days_text)
        meeting = re.search(r"Место и время сбора</h4>\s*<p>(.*?)</p>", card, flags=re.S)

        offers.append(
            offer(
                company="azimut",
                title=title,
                description=description,
                url=f"{url}#{anchor.group(1)}" if anchor else url,
                destinations=where,
                priceKzt=money(text_of(price.group(1))) if price else None,
                priceNote="perPerson",
                days=int(days.group(1)) if days else 1,
                durationLabel=text_of(tag.group(1)) if tag else None,
                dates=sorted(set(dates)),
                meetingPoint=text_of(meeting.group(1)) if meeting else None,
            )
        )
    return offers


def parse_azimut_new_year() -> list[dict]:
    """New Year 2027 page: cards with «31.12.2026–02.01.2027 · 3 дня / 2 ночи» and «75 000 ₸ с человека»."""
    url = f"{AZIMUT}/novogodnie-i-zimnie-tury"
    page = fetch(url)
    offers = []
    for card in re.findall(r'<article class="ik-card".*?</article>', page, flags=re.S):
        title = text_of(re.search(r"<h3[^>]*>(.*?)</h3>", card, flags=re.S).group(1))
        region = text_of((re.search(r'class="ik-tag">(.*?)</div>', card, flags=re.S) or [None, ""])[1])
        description = text_of((re.search(r"</h3>\s*<p>(.*?)</p>", card, flags=re.S) or [None, ""])[1])
        location = text_of((re.search(r'class="ik-location">(.*?)</div>', card, flags=re.S) or [None, ""])[1])
        panel = text_of((re.search(r'class="ik-panel">(.*?)</div>', card, flags=re.S) or [None, ""])[1])
        price = re.search(r"(\d[\d\s]*\d)\s*₸\s*(?:с|за)\s*(?:человека|взрослого)", panel)
        where = destinations_of(title, region, description)
        if not where or not price or "Кыргызстан" in region:
            continue  # no published price, or not one of our places
        anchor = re.search(r'id="([^"]+)"', card)
        duration = re.search(r"\d+\s*(?:дн\w*|день)\s*/\s*\d+\s*ноч\w*", location)
        offers.append(
            offer(
                company="azimut",
                title=title,
                description=description,
                url=f"{url}#{anchor.group(1)}" if anchor else url,
                destinations=where,
                priceKzt=money(price.group(1)),
                priceNote="perPerson",
                days=days_of(duration.group(0)) if duration else 1,
                durationLabel=duration.group(0) if duration else None,
                dates=sorted(set(dotted_dates(location + " " + panel))),
            )
        )
    return offers


def parse_azimut_calendar() -> list[dict]:
    """2027 tour calendar: one card per month and tour, «22.04, 29.04.2027 … от 33 500 тг»."""
    url = f"{AZIMUT}/kalendar-turov-2027"
    page = fetch(url)
    tours: dict[str, dict] = {}
    for card in re.split(r'class="lpc-product-name lpc-product-4__item', page)[1:]:
        caption = re.search(r'lpc-product-4__caption[^>]*>(.*?)</div>', card, flags=re.S)
        desc = re.search(r'lpc-product-4__desc[^>]*>(.*?)</div>', card, flags=re.S)
        price = re.search(r'data-price-product="([^"]*)"', card)
        link = re.search(r'<a href="(/[^"]+)"[^>]*>Подробнее', card)
        if not caption or not price or not link:
            continue
        title = text_of(caption.group(1))
        price_text = text_of(price.group(1))
        if not re.search(r"тг|₸|тенге", price_text):
            continue  # prices in dollars: the app shows tenge only
        where = destinations_of(title, link.group(1))
        if not where:
            continue
        tour_url = AZIMUT + link.group(1)
        tour = tours.setdefault(
            tour_url,
            offer(
                company="azimut",
                title=title,
                url=tour_url,
                destinations=where,
                priceKzt=money(price_text),
                priceNote="perPerson",
                days=days_of(title),
                durationLabel=None,
                dates=[],
            ),
        )
        tour["dates"] = sorted(set(tour["dates"] + dotted_dates(text_of(desc.group(1)) if desc else "")))
    return list(tours.values())


def parse_azimut() -> list[dict]:
    return parse_azimut_weekend() + parse_azimut_new_year() + parse_azimut_calendar()


# ---------- Algri Travel: the weekend tours table «Экскурсия | Даты | Стоимость | Время выезда» ----------

ALGRI = "https://algritravel.kz"


def parse_algri() -> list[dict]:
    url = f"{ALGRI}/tury_vyhodnogo_dnya"
    page = fetch(url)
    offers = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", page, flags=re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, flags=re.S)
        if len(cells) < 4:
            continue
        name_cell, dates_cell, price_cell = cells[1], cells[2], cells[3]
        strong = re.search(r"<strong>(.*?)</strong>", name_cell, flags=re.S)
        title = text_of(strong.group(1) if strong else name_cell)
        description = text_of(name_cell).replace(title, "", 1).strip() or None
        link = re.search(r'href="([^"]+)"', name_cell)
        tour_url = (link.group(1) if link.group(1).startswith("http") else ALGRI + link.group(1)) if link else url
        where = destinations_of(title, tour_url)
        price = re.search(r"(\d[\d\s]*)\s*(?:тенге|тг)", text_of(price_cell))
        if not where or not price:
            continue
        when = text_of(dates_cell)
        dates = word_dates(when)
        days = re.search(r"\((\d+)\s*дн", title)
        offers.append(
            offer(
                company="algri",
                title=re.sub(r"\s*\(\d+\s*д\w*\)\s*$", "", title).strip(),
                description=description,
                url=tour_url,
                destinations=where,
                priceKzt=money(price.group(1)),
                priceNote="perPerson",
                days=int(days.group(1)) if days else 1,
                durationLabel=f"{days.group(1)} дня" if days else "1 день",
                dates=sorted(set(dates)),
                schedule=None if dates else when or None,  # «нет набора», «Ближайший тур весной»…
            )
        )
    return offers


# ---------- Monte: private hikes with a guide, price per person depends on the group size ----------

MONTE_PAGES = [
    "https://mnt.kz/bao",
    "https://mnt.kz/kok-zhailau",
    "https://mnt.kz/tri-brata",
    "https://mnt.kz/pik-kumbel",
    "https://mnt.kz/butakovskiy-vodopad",
    "https://mnt.kz/kolsai-tri-ozera",
    "https://mnt.kz/kolsai-kaindy-sharyn",
    "https://mnt.kz/zimniy-kolsai",
    "https://mnt.kz/sharyn-aidahar",
    "https://mnt.kz/kairak",
    "https://mnt.kz/pik-chimbulachka",
    "https://mnt.kz/ozera-titova",
    "https://mnt.kz/pereval-titova",
    "https://mnt.kz/kazachi-ozera",
]


def parse_monte() -> list[dict]:
    offers = []
    for url in MONTE_PAGES:
        try:
            page = fetch(url)
        except Exception as error:
            print(f"  monte: {url} failed ({error})", file=sys.stderr)
            continue
        text = text_of(page)
        title = text_of(re.search(r"<title>(.*?)</title>", page, flags=re.S).group(1))
        title = re.split(r"[.!|]\s", title)[0].strip()
        per_person = [(int(n), money(p)) for n, p in re.findall(r"(\d+) человек\w*\s+[\d\s]+тг\s+([\d\s]+?)\s*тг/чел", text)]
        single = re.search(r"1 человек\s+([\d\s]+?)\s*тг", text)
        group_tour = re.search(r"Цена:?\s*(\d[\d\s]*?)\s*тг", text, flags=re.I)
        duration = re.search(r"Продолжительность\s+(около\s+)?([\d\-–]+\s+(?:час\w*|дн\w*|день))", text)
        label = (duration.group(2) if duration else "").strip()
        private = re.search(r"индивидуальн\w* поход\w* с гидом", text, flags=re.I)  # «Цены на индивидуальные походы с гидом»
        if per_person or single:
            group, cheapest = min(per_person, key=lambda pair: pair[1]) if per_person else (1, money(single.group(1)))
            price, note = cheapest, f"group:{group}"
        elif group_tour:
            price, note = money(group_tour.group(1)), "perPerson"
        else:
            print(f"  monte: no prices on {url}", file=sys.stderr)
            continue
        offers.append(
            offer(
                company="monte",
                title=title,
                url=url,
                destinations=destinations_of(title, url),
                priceKzt=price,
                priceNote=note,
                days=days_of(label),
                durationLabel=label or None,
                dates=[],  # the schedule is a JavaScript booking widget
                schedule="Индивидуальный поход с гидом" if private and note != "perPerson" else None,
            )
        )
    return offers


# ---------- toor.kz: catalogue pages, one <article class="ts-card"> per tour ----------

TOOR = "https://toor.kz"
TOOR_PAGES = [
    "kolsaj", "kolsaj-i-kaindy", "charynskij-kanyon", "bolshoe-almatinskoe-ozero", "plato-assy",
    "turgenskie-vodopady", "poyuschie-barhany", "ekskursii-po-gorodu/medeu", "gornolyzhnye/shymbulak",
    "peshie", "zimnie", "vyhodnogo-dnya",
]
TOOR_FORMATS = {"gruppovoj", "mini", "deti"}  # skip private tours and transfers: their price is for a car


def parse_toor() -> list[dict]:
    offers: dict[str, dict] = {}
    for path in TOOR_PAGES:
        try:
            page = fetch(f"{TOOR}/{path}/")
        except Exception as error:
            print(f"  toor: {path} failed ({error})", file=sys.stderr)
            continue
        for card in re.findall(r'<article class="ts-card".*?</article>', page, flags=re.S):
            url = re.search(r'href="([^"]+)"', card).group(1)
            fmt = (re.search(r'data-format="([^"]*)"', card) or [None, ""])[1]
            if url in offers or fmt not in TOOR_FORMATS:
                continue
            title = text_of(re.search(r'class="ts-card__t">(.*?)</h3>', card, flags=re.S).group(1))
            description = text_of((re.search(r'class="ts-card__ex">(.*?)</p>', card, flags=re.S) or [None, ""])[1])
            meta = re.search(r'class="ts-card__meta">(.*?)</div>', card, flags=re.S)
            spans = [text_of(s) for s in re.findall(r"<span>(.*?)</span>", meta.group(1), flags=re.S)] if meta else []
            schedule = next((s.split(":", 1)[1].strip() for s in spans if s.startswith("Дни:")), None)
            label = next((s for s in spans if not s.startswith("Дни:")), None)
            price = re.search(r'class="ts-price">(.*?)</div>', card, flags=re.S)
            where = destinations_of(title, description, url)
            if not where or not price:
                continue
            offers[url] = offer(
                company="toor",
                title=title,
                description=description or None,
                url=url,
                destinations=where,
                priceKzt=money(text_of(price.group(1))),
                priceNote="perPerson",
                days=days_of(label),
                durationLabel=label,
                dates=[],  # the site publishes days of the week, not calendar dates
                schedule=schedule,
            )
    return list(offers.values())


# ---------- Equipment rental ----------

RENTALS_URL = "https://sxodim.com/almaty/article/idu-v-pohod-i-beru-s-soboy-5-mest-v-almaty-gde-mozhno-arendovat-snaryazhenie"
RENTAL_ITEMS = {
    "tent2": r"двухместная палатка",
    "sleepingBag": r"спальный мешок",
    "mat": r"каремат",
    "combo2": r"комбо на двоих",
}


def parse_rentals(previous: dict) -> dict:
    """Sxodim's list of rental shops in Almaty (prices per day), one <h2> per shop."""
    page = fetch(RENTALS_URL)
    updated = re.search(r'dateModified"?\s*[:=]\s*"(\d{4}-\d{2}-\d{2})', page)
    before = {shop["id"]: shop for shop in previous.get("shops", [])}
    body = re.sub(r"<script.*?</script>|<style.*?</style>", " ", page, flags=re.S)
    shops = []
    for section in re.split(r"<h2[^>]*>", body)[1:]:
        name = text_of(section.split("</h2>")[0])
        text = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<br\s*/?>|</p>|</li>", "\n", section)))
        text = re.sub(r"[ \t\u200b]+", " ", text)
        cost = re.search(r"Стоимость аренды\s*:\s*([^\n]+)", text)
        if not cost:
            continue
        prices = {}
        for key, pattern in RENTAL_ITEMS.items():
            found = re.search(pattern + r"\s*—\s*(от\s+)?(\d[\d\s]*)\s*тенге", cost.group(1))
            if found:
                prices[key] = {"priceKzt": money(found.group(2)), "from": bool(found.group(1))}
        shop_id = re.sub(r"\W+", "-", name.lower()).strip("-")
        handle = re.search(r"\(@([\w.]+)\)", section)
        address = re.search(r"Адрес\s*:\s*([^\n]+)", text)
        hours = re.search(r"Режим работы\s*:\s*([^\n]+)", text)
        shops.append(
            {
                "id": shop_id,
                "name": name,
                # the article no longer prints @handles under its Instagram embeds: keep the ones read before
                "instagram": handle.group(1) if handle else before.get(shop_id, {}).get("instagram"),
                "address": address.group(1).strip().strip(",") if address else None,
                "hours": hours.group(1).strip() if hours else None,
                "site": None,
                "priceSource": None,
                "prices": prices,
            }
        )
    return {
        "source": "sxodim.com",
        "sourceUrl": RENTALS_URL,
        "sourceUpdated": updated.group(1) if updated else None,
        "checkedAt": TODAY.isoformat(),
        "shops": shops,
    }


def jaigoi_prices() -> dict:
    """JaiGoi's own price list: «Снаряжение День Сутки … Лыжи и ботинки 4 500 ₸ 5 000 ₸ …» (the day price)."""
    url = "https://jaigoi.kz/ceny-arenda-snaryazheniya-almaty/"
    page_text = text_of(fetch(url))
    text = page_text[page_text.find("Прайс на отдельные позиции"):]
    items = {
        "skiSet": r"Лыжи и ботинки",
        "skiFullKit": r"Взрослый \(от 23 лет\)",
        "skiPants": r"Штаны",
        "helmet": r"Шлем(?! с визором)",
        "goggles": r"Очки \(маска\)",
        "gloves": r"Перчатки",
        "skates": r"Коньки",
    }
    prices = {}
    for key, label in items.items():
        found = re.search(label + r"\s+(\d[\d\s]*?)\s*₸", text)
        if found:
            prices[key] = {"priceKzt": money(found.group(1)), "from": False, "sourceUrl": url}
    extra = {"id": "jaigoi", "site": "https://jaigoi.kz", "priceSource": url, "prices": prices}
    hours = re.search(r"Курмангазы, 33 \((ежедневно [^)]+)\)", text_of(fetch("https://jaigoi.kz/")))
    if hours:
        extra["hours"] = hours.group(1)  # the shop's own site is newer than the article
    return extra


def skadi_prices() -> dict:
    """Skadi's site: «Аренда полного комбо от 3 490₸» (a ski or snowboard set)."""
    url = "https://skadi.kz/"
    page = fetch(url)
    found = re.search(r"Аренда полного комбо от\s*(\d[\d\s]*?)\s*₸", text_of(page))
    handle = re.search(r"instagram\.com/([\w.]+)", page)
    prices = {"skiSet": {"priceKzt": money(found.group(1)), "from": True, "sourceUrl": url}} if found else {}
    extra = {"id": "skadi", "site": "https://skadi.kz", "priceSource": url, "prices": prices}
    if handle:
        extra["instagram"] = handle.group(1)  # the shop's own account (Sxodim embedded a blogger's post)
    return extra


def monte_rental() -> dict:
    """Monte's gear list for its hikes: «Трекинговые палочки 1 500 тг/ пара»."""
    url = "https://mnt.kz/snaryazhenie"
    text = text_of(fetch(url))
    items = {"trekkingPoles": r"Трекинговые палочки", "microspikes": r"Ледоступы", "gaiters": r"Снегозащитные фонарики"}
    prices = {}
    for key, label in items.items():
        found = re.search(label + r"\s+(\d[\d\s]*?)\s*тг\s*/\s*пара", text)
        if found:
            prices[key] = {"priceKzt": money(found.group(1)), "from": False, "sourceUrl": url}
    return {
        "id": "monte",
        "name": "Monte",
        "instagram": "monte_almaty",
        "address": None,
        "hours": None,
        "note": "Прокат для участников походов Monte",
        "site": "https://mnt.kz",
        "priceSource": url,
        "prices": prices,
    }


SHOP_SITES = [jaigoi_prices, skadi_prices, monte_rental]


def add_shop_sites(rentals: dict, previous: dict) -> None:
    """Merge prices from the shops' own sites; a site that fails keeps the prices read last time."""
    shops = {shop["id"]: shop for shop in rentals["shops"]}
    before = {shop["id"]: shop for shop in previous.get("shops", [])}
    for read in SHOP_SITES:
        try:
            extra = read()
        except Exception as error:
            print(f"  rentals: {read.__name__} failed ({error}), keeping old prices", file=sys.stderr)
            old = before.get(read.__name__.split("_")[0], {})
            extra = {key: old.get(key) for key in ("id", "site", "priceSource") if old.get(key)}
            extra["prices"] = {k: v for k, v in old.get("prices", {}).items() if v.get("sourceUrl")}
            if "id" not in extra:
                continue
        shop = shops.get(extra["id"])
        if shop is None:
            shop = {key: value for key, value in extra.items() if key != "prices"} | {"prices": {}}
            rentals["shops"].append(shop)
            shops[shop["id"]] = shop
        for key in ("site", "priceSource", "instagram", "hours"):
            if extra.get(key):
                shop[key] = extra[key]
        shop["prices"].update(extra["prices"])
    rentals["priceSources"] = [
        {"shop": shop["id"], "url": shop["priceSource"]} for shop in rentals["shops"] if shop.get("priceSource")
    ]


COMPANIES = {
    "azimut": {"name": "Azimut Travel", "site": "https://azimut-travel.kz", "parse": parse_azimut},
    "algri": {"name": "Algri Travel", "site": "https://algritravel.kz", "parse": parse_algri},
    "monte": {"name": "Monte", "site": "https://mnt.kz", "parse": parse_monte},
    "toor": {"name": "toor.kz", "site": "https://toor.kz", "parse": parse_toor},
}


def main() -> None:
    default_out = Path(__file__).resolve().parents[2] / "mobile" / "src" / "data" / "offers.json"
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--out", type=Path, default=default_out)
    args = parser.parse_args()

    offers, sources = [], []
    for key, company in COMPANIES.items():
        try:
            found = company["parse"]()
            found = [o for o in found if o["destinations"]]
            for index, item in enumerate(found):
                item["id"] = f"{key}-{index + 1}"
            offers += found
            sources.append({"id": key, "name": company["name"], "site": company["site"], "ok": True, "count": len(found)})
            print(f"{company['name']}: {len(found)} offers")
        except Exception as error:  # one broken site must not stop the others
            sources.append({"id": key, "name": company["name"], "site": company["site"], "ok": False, "count": 0})
            print(f"{company['name']}: FAILED ({error})", file=sys.stderr)

    data = {"generatedAt": dt.datetime.now().isoformat(timespec="seconds"), "sources": sources, "offers": offers}
    args.out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"→ {args.out} ({len(offers)} offers)")

    rentals_out = args.out.with_name("rentals.json")
    try:
        previous = json.loads(rentals_out.read_text(encoding="utf-8")) if rentals_out.exists() else {}
        rentals = parse_rentals(previous)
        if not rentals["shops"]:
            raise ValueError("no shops found on the page")
        add_shop_sites(rentals, previous)
        rentals_out.write_text(json.dumps(rentals, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"→ {rentals_out} ({len(rentals['shops'])} rental shops)")
    except Exception as error:
        print(f"Rentals: FAILED ({error}), {rentals_out} left as it was", file=sys.stderr)


if __name__ == "__main__":
    main()
