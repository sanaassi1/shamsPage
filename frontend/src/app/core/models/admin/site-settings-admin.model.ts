export type WhyChooseUsIconKey = 'QUALITY' | 'VARIETY' | 'DETAIL' | 'SPEED';

export interface WhyChooseUsItemAdmin {
  id: string;
  iconKey: WhyChooseUsIconKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  displayOrder: number;
}

export interface SiteSettingsAdmin {
  heroHeadlineAr: string | null;
  heroHeadlineEn: string | null;
  heroSubtitleAr: string | null;
  heroSubtitleEn: string | null;
  heroCtaAr: string | null;
  heroCtaEn: string | null;
  heroImageUrl: string | null;
  aboutTextAr: string | null;
  aboutTextEn: string | null;
  aboutImageUrl: string | null;
  whyTitleAr: string | null;
  whyTitleEn: string | null;
  whyChooseUsItems: WhyChooseUsItemAdmin[];
  footerTextAr: string | null;
  footerTextEn: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  addressAr: string | null;
  addressEn: string | null;
  googleMapsUrl: string | null;
  updatedAt: string;
}

export interface WhyChooseUsItemUpdatePayload {
  id: string;
  iconKey: WhyChooseUsIconKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  displayOrder: number;
}

export interface SiteSettingsUpdatePayload {
  heroHeadlineAr: string | null;
  heroHeadlineEn: string | null;
  heroSubtitleAr: string | null;
  heroSubtitleEn: string | null;
  heroCtaAr: string | null;
  heroCtaEn: string | null;
  aboutTextAr: string | null;
  aboutTextEn: string | null;
  whyTitleAr: string | null;
  whyTitleEn: string | null;
  whyChooseUsItems: WhyChooseUsItemUpdatePayload[];
  footerTextAr: string | null;
  footerTextEn: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  addressAr: string | null;
  addressEn: string | null;
  googleMapsUrl: string | null;
}
