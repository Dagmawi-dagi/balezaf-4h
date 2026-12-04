-- Correct the founding date and align the About timeline with the company
-- history: founded in 1948, with documented production capacity from 2018.

-- The original seed treated a later year as the foundation year. Move that
-- entry back to the 1948 founding instead of leaving the site with a
-- contradictory story.
UPDATE "about_timeline_entries"
SET "yearEn" = '1948',
    "yearAm" = '1948',
    "titleEn" = 'Foundation in Addis Ababa',
    "titleAm" = 'በአዲስ አበባ መመስረት',
    "descriptionEn" = 'Balezaf Biherawi Alcohol & Liquor Factory is founded in Addis Ababa, beginning a tradition of local distillation that would grow into one of Ethiopia''s largest portable-alcohol and liquor producers.',
    "descriptionAm" = 'ባለዛፍ ብሔራዊ አልኮልና መጠጥ ፋብሪካ በአዲስ አበባ ተመስርቶ ከኢትዮጵያ ትላልቅ የአልኮልና የመጠጥ አምራቾች አንዱ የሆነውን የአካባቢ ማጣራት ወግ ጀመረ።',
    "sortOrder" = 0,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "titleEn" = 'Foundation & Commissioning';

-- Only existing installations need the new rows; fresh databases are seeded
-- from app/data/about-timeline.json after migrations run.
INSERT INTO "about_timeline_entries"
  ("id", "yearEn", "yearAm", "titleEn", "titleAm", "descriptionEn", "descriptionAm", "sortOrder", "isPublished", "createdAt", "updatedAt")
SELECT
  concat('about-timeline-', substr(md5(random()::text || clock_timestamp()::text), 1, 24)),
  '1948',
  '1948',
  'Foundation in Addis Ababa',
  'በአዲስ አበባ መመስረት',
  'Balezaf Biherawi Alcohol & Liquor Factory is founded in Addis Ababa, beginning a tradition of local distillation that would grow into one of Ethiopia''s largest portable-alcohol and liquor producers.',
  'ባለዛፍ ብሔራዊ አልኮልና መጠጥ ፋብሪካ በአዲስ አበባ ተመስርቶ ከኢትዮጵያ ትላልቅ የአልኮልና የመጠጥ አምራቾች አንዱ የሆነውን የአካባቢ ማጣራት ወግ ጀመረ።',
  0,
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "about_timeline_entries")
  AND NOT EXISTS (SELECT 1 FROM "about_timeline_entries" WHERE "yearEn" = '1948');

INSERT INTO "about_timeline_entries"
  ("id", "yearEn", "yearAm", "titleEn", "titleAm", "descriptionEn", "descriptionAm", "sortOrder", "isPublished", "createdAt", "updatedAt")
SELECT
  concat('about-timeline-', substr(md5(random()::text || clock_timestamp()::text), 1, 24)),
  '2012',
  '2012',
  'Modern Manufacturing Campus',
  'ዘመናዊ የማምረቻ ማዕከል',
  'The Addis Ababa manufacturing campus is modernized, strengthening distillation, laboratory and bottling capacity for national distribution.',
  'የአዲስ አበባ የማምረቻ ማዕከል ተዘመነ፤ የማጣራት፣ የላብራቶሪ እና የማሸጊያ አቅም ተጠናክሮ ለሀገር አቀፍ ስርጭት ተዘጋጀ።',
  1,
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "about_timeline_entries")
  AND NOT EXISTS (
    SELECT 1 FROM "about_timeline_entries"
    WHERE "yearEn" = '2012' AND "titleEn" = 'Modern Manufacturing Campus'
  );

INSERT INTO "about_timeline_entries"
  ("id", "yearEn", "yearAm", "titleEn", "titleAm", "descriptionEn", "descriptionAm", "sortOrder", "isPublished", "createdAt", "updatedAt")
SELECT
  concat('about-timeline-', substr(md5(random()::text || clock_timestamp()::text), 1, 24)),
  '2018',
  '2018',
  '6,000 Bottles per Hour',
  'በሰዓት 6,000 ጠርሙሶች',
  'Documented production reaches 6,000 bottles per hour, with roughly 40,000 bottles washed each day across 14 product lines, from 25%–43% spirits to 96.8% pure alcohol.',
  'የምርት አቅም በሰዓት 6,000 ጠርሙስ ደርሶ፣ በየቀኑ ወደ 40,000 ጠርሙሶች ይታጠባሉ፤ በ14 የምርት መስመሮች ከ25%–43% አልኮል ያላቸው መጠጦችና 96.8% ንፁህ አልኮል ይመረታሉ።',
  3,
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "about_timeline_entries")
  AND NOT EXISTS (
    SELECT 1 FROM "about_timeline_entries"
    WHERE "yearEn" = '2018' AND "titleEn" = '6,000 Bottles per Hour'
  );

-- Replace the unsourced 65% water-saving claim with a more cautious
-- description of the ongoing cleaner-production programme.
UPDATE "about_timeline_entries"
SET "titleEn" = 'Cleaner Production & Water Recovery',
    "titleAm" = 'ንፁህ ምርትና የውሃ መልሶ መጠቀም',
    "descriptionEn" = 'Invested in water recovery, waste reduction and more efficient utilities, continuing a long-term effort to reduce the environmental footprint of distillation.',
    "descriptionAm" = 'የውሃ መልሶ መጠቀም፣ ቆሻሻ መቀነስና የበለጠ ቀልጣፋ የኃይል አገልግሎት ላይ ኢንቨስት በማድረግ የማጣራት ሂደት የአካባቢ ተጽዕኖን ለመቀነስ ቀጠለ።',
    "sortOrder" = 5,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "titleEn" = 'Closed-Loop Sustainability Initiative';

UPDATE "about_timeline_entries"
SET "titleEn" = 'National Distribution & Community Supply',
    "titleAm" = 'ሀገር አቀፍ ስርጭትና የማህበረሰብ አቅርቦት',
    "descriptionEn" = 'Balezaf supplies pure alcohol to liquor factories and finished spirits to hotels, bars, restaurants and rural communities, alongside denatured alcohol for salons, hospitals and pharmacies.',
    "descriptionAm" = 'ባለዛፍ ለመጠጥ ፋብሪካዎች ንፁህ አልኮል፣ ለሆቴሎች፣ ለባሮች፣ ለሬስቶራንቶችና ለገጠር ማህበረሰቦች የተጠናቀቁ መጠጦች፣ እንዲሁም ለሳሎኖች፣ ለሆስፒታሎችና ለፋርማሲዎች ዲኔቸርድ አልኮል ያቀርባል።',
    "sortOrder" = 6,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "titleEn" = 'National Distribution & Beyond';

-- Keep the public timeline in the intended order.
UPDATE "about_timeline_entries" SET "sortOrder" = 0, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '1948';
UPDATE "about_timeline_entries" SET "sortOrder" = 1, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '2012';
UPDATE "about_timeline_entries" SET "sortOrder" = 2, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '2016';
UPDATE "about_timeline_entries" SET "sortOrder" = 3, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '2018';
UPDATE "about_timeline_entries" SET "sortOrder" = 4, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '2020';
UPDATE "about_timeline_entries" SET "sortOrder" = 5, "updatedAt" = CURRENT_TIMESTAMP WHERE "yearEn" = '2024';
UPDATE "about_timeline_entries"
SET "sortOrder" = 6, "updatedAt" = CURRENT_TIMESTAMP
WHERE "titleEn" IN ('National Distribution & Beyond', 'National Distribution & Community Supply');
