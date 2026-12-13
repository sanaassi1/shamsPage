import { Routes } from '@angular/router';

import { PublicLayout } from './layout/public-layout/public-layout';
import { Home } from './features/home/home';
import { Categories } from './features/categories/categories';
import { CategoryDetail } from './features/category-detail/category-detail';
import { ProductDetail } from './features/product-detail/product-detail';
import { AdminLogin } from './features/admin/login/admin-login';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { DashboardOverview } from './features/admin/dashboard/dashboard-overview';
import { CategoryList } from './features/admin/categories/category-list/category-list';
import { CategoryForm } from './features/admin/categories/category-form/category-form';
import { ProductList } from './features/admin/products/product-list/product-list';
import { ProductForm } from './features/admin/products/product-form/product-form';
import { FeaturedProducts } from './features/admin/featured/featured-products';
import { SiteSettingsForm } from './features/admin/settings/site-settings-form';
import { ChangePasswordForm } from './features/admin/account/change-password-form';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home, title: 'SHAMS Printing' },
      { path: 'categories', component: Categories, title: 'Categories | SHAMS Printing' },
      { path: 'categories/:categoryId', component: CategoryDetail, title: 'Category | SHAMS Printing' },
      { path: 'products/:productId', component: ProductDetail, title: 'Product | SHAMS Printing' },
    ],
  },
  { path: 'admin/login', component: AdminLogin, title: 'Admin Login | SHAMS Printing' },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardOverview, title: 'Dashboard | SHAMS Printing' },
      { path: 'categories', component: CategoryList, title: 'Manage Categories | SHAMS Printing' },
      { path: 'categories/new', component: CategoryForm, title: 'New Category | SHAMS Printing' },
      { path: 'categories/:categoryId/edit', component: CategoryForm, title: 'Edit Category | SHAMS Printing' },
      { path: 'products', component: ProductList, title: 'Manage Products | SHAMS Printing' },
      { path: 'products/new', component: ProductForm, title: 'New Product | SHAMS Printing' },
      { path: 'products/:productId/edit', component: ProductForm, title: 'Edit Product | SHAMS Printing' },
      { path: 'featured', component: FeaturedProducts, title: 'Our Work | SHAMS Printing' },
      { path: 'settings', component: SiteSettingsForm, title: 'Website Settings | SHAMS Printing' },
      {
        path: 'change-password',
        component: ChangePasswordForm,
        title: 'Change Password | SHAMS Printing',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
