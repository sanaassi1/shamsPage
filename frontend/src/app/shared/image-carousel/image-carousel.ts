import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  QueryList,
  ViewChildren,
  input,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { EmptyState } from '../ui/empty-state/empty-state';

@Component({
  selector: 'app-image-carousel',
  imports: [EmptyState, TranslatePipe],
  templateUrl: './image-carousel.html',
  styleUrl: './image-carousel.scss',
})
export class ImageCarousel implements AfterViewInit, OnDestroy {
  readonly images = input.required<string[]>();
  readonly altText = input.required<string>();

  @ViewChildren('slide') private readonly slideRefs!: QueryList<ElementRef<HTMLElement>>;

  readonly currentIndex = signal(0);

  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    if (this.images().length <= 1 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const slides = this.slideRefs.toArray();
    this.observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!mostVisible) {
          return;
        }
        const index = slides.findIndex((slide) => slide.nativeElement === mostVisible.target);
        if (index >= 0) {
          this.currentIndex.set(index);
        }
      },
      { threshold: 0.6 },
    );

    slides.forEach((slide) => this.observer?.observe(slide.nativeElement));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  previous(): void {
    this.goTo(this.currentIndex() - 1);
  }

  next(): void {
    this.goTo(this.currentIndex() + 1);
  }

  goTo(index: number): void {
    const count = this.images().length;
    if (count === 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(index, count - 1));
    this.currentIndex.set(clamped);

    const target = this.slideRefs?.toArray()[clamped]?.nativeElement;
    target?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    // In right-to-left (Arabic) layout the next slide sits to the left.
    const towardsNext = (event.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl');
    if (towardsNext) {
      this.next();
    } else {
      this.previous();
    }
  }
}
