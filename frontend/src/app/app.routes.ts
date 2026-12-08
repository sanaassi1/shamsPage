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
      { path: '', component: Home, title: 'SHAMS Printing' },
      { path: 'categories', component: Categories, title: 'Categories | SHAMS Printing' },
      { path: 'categories/:categoryId', component: CategoryDetail, title: 'Category | SHAMS Printing' },
      { path: 'products/:productId', component: ProductDetail, title: 'Product | SHAMS Printing' },
      { path: '**', redirectTo: '' },
    ],
  },
];
