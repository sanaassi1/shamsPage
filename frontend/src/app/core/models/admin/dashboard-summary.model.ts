import { ProductAdmin } from './product-admin.model';

export interface DashboardSummary {
  totalCategories: number;
  totalProducts: number;
  recentProducts: ProductAdmin[];
  featuredProducts: ProductAdmin[];
}
