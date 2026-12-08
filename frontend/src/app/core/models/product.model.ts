export interface ProductSummary {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  mainImageUrl: string | null;
}

export interface ProductCategoryRef {
  id: string;
  nameAr: string;
  nameEn: string;
}

export interface ProductDetail {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  category: ProductCategoryRef;
  imageUrls: string[];
}
