CREATE TABLE website_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1,
    hero_headline_ar VARCHAR(300),
    hero_headline_en VARCHAR(300),
    hero_subtitle_ar VARCHAR(500),
    hero_subtitle_en VARCHAR(500),
    hero_cta_ar VARCHAR(100),
    hero_cta_en VARCHAR(100),
    hero_image_url VARCHAR(500),
    hero_image_public_id VARCHAR(255),
    about_text_ar TEXT,
    about_text_en TEXT,
    about_image_url VARCHAR(500),
    about_image_public_id VARCHAR(255),
    why_title_ar VARCHAR(300),
    why_title_en VARCHAR(300),
    footer_text_ar VARCHAR(500),
    footer_text_en VARCHAR(500),
    phone VARCHAR(50),
    whatsapp_number VARCHAR(50),
    instagram_url VARCHAR(300),
    facebook_url VARCHAR(300),
    address_ar VARCHAR(500),
    address_en VARCHAR(500),
    google_maps_url VARCHAR(500),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_website_settings_single_row CHECK (id = 1)
);

CREATE TABLE why_choose_us_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_id SMALLINT NOT NULL REFERENCES website_settings (id),
    icon_key VARCHAR(50) NOT NULL,
    title_ar VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    display_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO website_settings (id) VALUES (1);

INSERT INTO why_choose_us_items (setting_id, icon_key, title_ar, title_en, description_ar, description_en, display_order) VALUES
 (1, 'QUALITY', 'جودة الطباعة', 'Printing Quality', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 1),
 (1, 'VARIETY', 'تنوع المنتجات والخدمات', 'Variety of Products & Services', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 2),
 (1, 'DETAIL', 'دقة في التفاصيل', 'Attention to Detail', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 3),
 (1, 'SPEED', 'سرعة التنفيذ', 'Speed of Execution', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 4);
