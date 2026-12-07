import { Routes } from '@angular/router';

import { PublicLayout } from './layout/public-layout/public-layout';
import { Home } from './features/home/home';
import { Categories } from './features/categories/categories';
import { CategoryDetail } from './features/category-detail/category-detail';
import { ProductDetail } from './features/product-detail/product-detail';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: Home },
      { path: 'categories', component: Categories },
      { path: 'categories/:categoryId', component: CategoryDetail },
      { path: 'products/:productId', component: ProductDetail },
      { path: '**', redirectTo: '' },
    ],
  },
];
