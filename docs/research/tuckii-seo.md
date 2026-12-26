# What AnyLink can learn from Tuckii's articles

Researched on 2026-12-26. The page-by-page inventory is in [tuckii-inventory.md](tuckii-inventory.md).

## Summary

- **Tuckii publishes help pages more than reviews.** 68 of its 90 English articles answer questions such as "where are my
  Chrome bookmarks?" or "can people see what I save on Instagram?". Only 22 compare apps.
- **In our searches, narrow questions did better than broad ones.** Tuckii was on Google's first page for 5 of the 16 queries
  we tried: three narrow how-tos and two specific to iPhone. It wasn't there for "raindrop.io alternative", "best app for saving links"
  or "best pocket alternatives 2026".
- **Translation multiplies everything.** 90 English articles become 790 article URLs in 14 languages, 18 of them written
  only for a local market. There is no Ukrainian or Russian blog, and AnyLink already speaks both.
- **AnyLink's opening is getting links out of chats.** It imports Telegram Saved Messages and WhatsApp chats for free. Most of
  the pages ranking for those questions explain the export and stop there.
- **Drafted:** Telegram Saved Messages, links in a WhatsApp chat, and the best app to save links on iPhone.

## What we checked, and what we can't know

- We crawled all 104 English URLs under `/blog`, `/guides` and `/tools`, one at a time, about a second apart, within
  `robots.txt`. Localized articles were counted from the sitemap, not read.
- Google was checked with US and English settings (`gl=us`, `hl=en`, `pws=0`), and Japanese ones for one query, from a
  signed-in browser in another country. Rankings move and vary by person, so one look is a hint, not a measurement.
- The 31,000 monthly visits are the figure we were given. We couldn't verify it or see traffic per page. **Anything below
  about what brings visits is inference.** No search volumes are quoted, because we have none.

## How Tuckii does it

### Size and pace

| Month (2026) | Jun | Jul | Aug | Sep | Oct | Nov | Dec (to the 26th) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| New English articles | 19 | 10 | 4 | 2 | 8 | 33 | 14 |

The app launched on 2026-06-29, three weeks after the first articles. Every one of the 90 has a modified date in October,
November or December, and 53 differ from their publication date. The US App Store listing has two ratings, so the site has
grown without much help from App Store reputation.

### Topic clusters

| Cluster | Articles | What it does |
| --- | --- | --- |
| Browsers: Chrome, Safari, Firefox, Edge, Samsung | 31 | Export, find, recover, sync, tidy |
| Saved items inside other apps: Instagram, TikTok, X, Reddit, LINE, Telegram | 31 | Where they are, who can see them, how to clear them |
| Best-of and alternatives | 21 | The pages that sell the app |
| Screenshots and photos | 7 | A newer branch, all from December, following the app's image feature |

There are also nine free browser tools, such as a link cleaner and a bookmarks file converter, and two product guides.

### The article template

- **Title:** the question as people type it, plus a qualifier in brackets. The median is 57 characters. Meta descriptions have a
  median of 159 and usually give the answer.
- **Body:** links to the other languages, on some pages a "Quick answer", then a table (73 of 90), steps per device, what can go wrong, a section about
  Tuckii, an FAQ (median 7 questions) and related reading. The median page has about 1,380 words, FAQ and links included.
- **Comparisons:** a table, "when to choose each", "Choose in 10 seconds", then "Our recommendation: Tuckii". Its own app is
  marked as "our app".
- **Sources:** links to Google, Apple, Instagram and TikTok help pages.
- **Schema:** Article, BreadcrumbList and FAQPage on all 90, HowTo on 62. The author is a first name, Dane.

### Internal links

Each article links to about 8 others. They converge on two pages: `best-app-for-saving-links` (linked from 48 of the 90) and
`save-links-from-any-app-tiktok-instagram` (42). So help pages bring people in and pass them to a page that sells.

### Languages

- One URL per language, `/de/blog/<slug>`, with the English slug kept, plus hreflang tags and `x-default`.
- Coverage is selective. The median article exists in 8 languages. Only the strongest candidates get all 14.
- Japanese (86) and Traditional Chinese (74) have nearly as many articles as English.
- Local topics are written from scratch: Mercari and Rakuten in Japan, KakaoTalk in Korea, Leboncoin in France, Shopee in Brazil.
- Ukrainian and Russian are missing. Russian has only the product guides.

### Where it ranks

Position is the place among ordinary results on the first page. A dash means we didn't see it there.

| Query | Tuckii | Who else is there |
| --- | --- | --- |
| LINE Keepメモ どこ (Japanese) | 4 | Money Forward, LINE Help, Rakuten Mobile |
| best app to save links on iphone | 4 | Reddit, LuckyNote, App Store, small app blogs |
| telegram saved messages export links | 5 | Telegram, Reddit, GitHub, small tools |
| bookmark app iphone no account | 6 | App Store pages, Savely, KeepSpot |
| where are firefox bookmarks stored | 9 | Mozilla, Stack Overflow, Reddit |
| raindrop.io alternative | – | SupaSidebar, Reddit, Product Hunt, G2 |
| best app for saving links | – | Reddit, LuckyNote, Raindrop.io, Zapier |
| best pocket alternatives 2026 | – | Fabric, SupaSidebar, Reddit, ZDNET |
| does tiktok notify when you save | – | TikTok, Quora, Reddit, Gizmodo |
| threads saved posts | – | Threads Help, Stashr |
| how to organize telegram saved messages | – | NutStash, Reddit, Telegram, Kipple |
| find all links in whatsapp chat | – | YouTube (4 videos), MakeUseOf, Swiva |
| export links from whatsapp chat | – | WhatsApp Help, Reddit, GitHub |
| how to export safari bookmarks from iphone | – | Apple, Reddit |
| find broken bookmarks dead links | – | Chrome extensions, small tools |
| price drop alert app any website iphone | – | App Store pages, Honey |

"Texting yourself links better way" was a 17th search, to test an idea. Tuckii has no article aimed at it, and didn't appear.

### What probably brings the visits (inference)

1. **Many small answers in many languages.** No single page has to win. The local-language results we saw, such as LINE in
   Japan, look easier than the English ones.
2. **Questions the platform's own help answers badly**, spread over several devices.
3. **Fresh dates and quick updates** when an app moves a menu.

The weak side is that a visitor asking where Chrome keeps its bookmarks may not want an app at all. 31,000 visits needn't mean
many installs. AnyLink should choose questions where the answer leads to something it does.

## Where AnyLink stands

| | Before this work | Now, on this branch |
| --- | --- | --- |
| Blog | None | `/blog` and `/blog/<slug>` |
| `sitemap.xml`, `robots.txt` | 404 on the live site | Both |
| Metadata | Title and description | Plus canonical and Open Graph on articles |
| Structured data | None | Article |
| Language | 14, picked by cookie or browser, all on one URL | The blog has one URL per language; the rest is unchanged |
| hreflang | None | On blog pages |

**What AnyLink really does**, from the code and `docs/adr/0003`:

- **Free, on one iPhone, without an account:** the share sheet, collections, tags, notes, images, highlights, a reader, search
  inside article text, smart collections, widgets, Shortcuts. Import from Safari, browser bookmark files, Telegram, WhatsApp
  and pasted text, with a dead-link check.
- **Pro, $2.99 a month or $19.99 a year:** the web library and sync, AI summaries and tags, layouts for products, articles, videos
  and recipes, price alerts, ongoing link checks, share links, export.
- **Not there:** Android, iPad and Mac apps, and iCloud sync. It needs iOS 26. The articles say so.

**Not downloadable yet.** Apple's public lookup returned nothing for AnyLink on 2026-12-26 in the US, the UK or Ukraine. 1.0 was
sent to App Review on 2026-12-25. The articles read `APP_STORE_URL`, so their wording changes by itself once it's set.

## Articles to write, in order

"Drafted" ones are on this branch. How winnable each is, is a judgment from the results above.

### 1. Organize Telegram Saved Messages, and get your links out (drafted)

- **Query:** how to organize telegram saved messages; telegram saved messages export links
- **Intent:** informational, with a job to finish
- **Angle:** Telegram's own tools first, then the export, then what to do with the file
- **Outline:** sort what's there › export › JSON or HTML › the 24-hour wait › turn it into a library › questions
- **Links to:** 2 and 3
- **Why AnyLink can win:** it reads the export for free and keeps the message around each link. Small sites already rank. In
  Ukrainian and Russian, Tuckii has no version.

### 2. Find every link in a WhatsApp chat, and save them all (drafted)

- **Query:** find all links in whatsapp chat; export links from whatsapp chat
- **Intent:** informational
- **Angle:** seeing links and taking them out are different jobs. Covers Restricted chat, which blocks exports
- **Outline:** one chat › every chat › export › when it's blocked › make a list › questions
- **Links to:** 1 and 3
- **Why AnyLink can win:** four of the nine results are videos, few cover export, and AnyLink opens the ZIP as it is.

### 3. The best app to save links on iPhone (drafted)

- **Query:** best app to save links on iphone; bookmark app iphone no account
- **Intent:** commercial
- **Angle:** free limits, accounts and prices with dates and sources, including where AnyLink is the wrong choice
- **Outline:** answer › table › app by app › do you need one › three questions › questions
- **Links to:** 1 and 2. Every later article should link here, as Tuckii does with its own.
- **Why AnyLink can win:** small app blogs hold much of the page. This is the hardest of the three, and matters as the page the
  others lead to.

### 4. Move Safari bookmarks off your iPhone

- **Query:** how to export safari bookmarks from iphone
- **Intent:** informational
- **Angle:** what's in the ZIP, what to untick (passwords and cards), where to take it
- **Outline:** export › what's inside › open it elsewhere › clean it up › delete the file
- **Links to:** 3 and 5
- **Why AnyLink can win:** it takes the ZIP unopened and reads only bookmarks. Apple will hold the top places.

### 5. Find the dead links in your bookmarks

- **Query:** find broken bookmarks; check bookmarks for dead links
- **Intent:** informational, close to choosing a tool
- **Angle:** what "dead" means: gone, moved, or only blocking robots
- **Outline:** by hand › on a computer › on iPhone › what to keep › finding old copies
- **Links to:** 3 and 4
- **Why AnyLink can win:** the check is free on import. The results are nearly all desktop extensions, so aim at the phone.

### 6. Message yourself links? How to find them again

- **Query:** texting yourself links; whatsapp message yourself
- **Intent:** informational
- **Angle:** the habit is fine, the finding is the problem
- **Outline:** why it works › why it stops › finding old ones › moving them out › a lighter routine
- **Links to:** 1, 2 and 3
- **Why AnyLink can win:** it ties 1 and 2 together, and it imports both chats and any pasted text.

### 7. Raindrop.io alternatives, for people who don't want an account

- **Query:** raindrop.io alternative without account
- **Intent:** commercial
- **Angle:** who should stay on Raindrop.io, whose free plan is generous
- **Outline:** reasons to leave › reasons to stay › options › moving
- **Links to:** 3 and 5
- **Why AnyLink can win:** only the narrow version is realistic. Test an import of Raindrop.io's file first.

### 8. Save recipes from any website without the life story

- **Query:** save recipes from websites app; where are my saved recipes
- **Intent:** mixed
- **Angle:** ingredients and steps kept, the page's story gone
- **Outline:** what to save › ways to save › keeping it when the page goes › organizing
- **Links to:** 3
- **Why AnyLink can win:** it has a recipe layout, but in Pro. Fix the known recipe reader gaps (NHS steps, "Makes serves 4") first.

### 9. Price drop alerts for any shop

- **Query:** price drop alert app any website iphone
- **Intent:** commercial
- **Angle:** what trackers can and can't read, and how often they look
- **Outline:** how tracking works › limits › options › setting one up
- **Links to:** 3
- **Why AnyLink can win:** weakly for now. App Store pages fill the results and alerts are Pro. Write it once there's demand.

**Not worth copying yet:** screenshot notifications, downloading reels and videos, and browser settings. They may bring visits, but
AnyLink has nothing to offer the reader, and download guides raise copyright questions.

**Free tools** are the next idea after articles. "Paste a chat export, get the links" could run in the browser on the parser in
`src/lib/import/parse.ts` and would support 1 and 2.

## Before this ships

- [x] The English drafts are approved (26 Dec 2026).
- [x] The three articles and the interface strings are translated into the 13 other languages. `articles.test.ts` compares each
      translation's structure and links with the English article.
- [x] Each language has its own URL, such as `/uk/blog/<slug>`, with hreflang and sitemap entries. `/blog` is English and `x-default`.
- [ ] A native speaker reads each translation. They were written by AI and nobody has checked them. Menu names come from Telegram's
      and WhatsApp's own translations, except WhatsApp's in Japanese and Korean, where its help pages are in English.
- [ ] `published` and `updated` in `src/content/blog/index.ts` are set to the real day, and prices are checked again.
- [ ] 1.0 is approved and `APP_STORE_URL` is set. Publishing earlier works, but sends readers to a page with nothing to download.
- [ ] The sitemap is submitted in Google Search Console, so the first results show which queries are real.

## Sources

- Tuckii: [sitemap](https://tuckii.app/sitemap-0.xml), [blog](https://tuckii.app/blog), [App Store](https://apps.apple.com/us/app/id6776568114)
- Telegram: [Saved Messages 2.0](https://telegram.org/blog/new-saved-messages-and-9-more), [export tool](https://telegram.org/blog/export-and-more), [Telegram Desktop's own texts](https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/Resources/langs/lang.strings). The exact 24 hours and the Mac App Store app's lack of an export come from AnyLink's import screen, not from Telegram.
- WhatsApp: [export](https://faq.whatsapp.com/1180414079177245), [search](https://faq.whatsapp.com/1131773267485499), [media, links and docs](https://faq.whatsapp.com/842274731791640), [Restricted chat](https://faq.whatsapp.com/715385484388016)
- Apps: [Raindrop.io pricing](https://raindrop.io/pro/buy), [GoodLinks](https://goodlinks.app/), [Instapaper Premium](https://www.instapaper.com/premium), and the US App Store listings of [GoodLinks](https://apps.apple.com/us/app/id1474335294), [Plinky](https://apps.apple.com/us/app/id1597187737) and [Later](https://apps.apple.com/us/app/id1507396839)
