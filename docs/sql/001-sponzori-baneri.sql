-- Sponzori: nivoi Medijski partner i Nazivni sponzor, polje Uloga; Baneri: Opis slike, Redosled, mesto KSS Shop
ALTER TYPE enum_sponsors_tier ADD VALUE IF NOT EXISTS 'media';
ALTER TYPE enum_sponsors_tier ADD VALUE IF NOT EXISTS 'naming';
ALTER TYPE enum_banners_slot ADD VALUE IF NOT EXISTS 'shop';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS role varchar;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS alt varchar;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 100;
