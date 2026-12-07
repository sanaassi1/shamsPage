CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    image_url VARCHAR(500),
    image_public_id VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_categories_name_ar_not_blank CHECK (btrim(name_ar) <> ''),
    CONSTRAINT chk_categories_name_en_not_blank CHECK (btrim(name_en) <> '')
);

CREATE INDEX idx_categories_is_active ON categories (is_active);
CREATE INDEX idx_categories_display_order ON categories (display_order);
