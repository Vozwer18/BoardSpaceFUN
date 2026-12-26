-- 250 base units = 1,250 GEM. Only the original Magic layouts are affected.
UPDATE city_fortune.tiles
SET price_usd = 250
WHERE world_id = 2 AND seats IN (4, 5, 6) AND revision = 1 AND kind = 'resort';
