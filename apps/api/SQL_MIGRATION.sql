-- Run this in your Neon SQL Editor to add new columns for farmer auth

ALTER TABLE farmers 
ADD COLUMN IF NOT EXISTS pin VARCHAR(10),
ADD COLUMN IF NOT EXISTS id_card_image TEXT,
ADD COLUMN IF NOT EXISTS email VARCHAR(255);

-- Update existing farmers with default PIN (they should change it)
UPDATE farmers SET pin = '0000' WHERE pin IS NULL;
