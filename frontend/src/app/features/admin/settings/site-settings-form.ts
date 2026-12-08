import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import {
  SiteSettingsAdmin,
  SiteSettingsUpdatePayload,
  WhyChooseUsIconKey,
} from '../../../core/models/admin/site-settings-admin.model';
import { SiteSettingsAdminService } from '../../../core/services/admin/site-settings-admin.service';
import { ApiError } from '../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { ImageUploadField } from '../../../shared/admin/image-upload-field/image-upload-field';

type SiteSettingsFormStatus = 'loading' | 'error' | 'ready';

const ICON_OPTIONS: WhyChooseUsIconKey[] = ['QUALITY', 'VARIETY', 'DETAIL', 'SPEED'];

type WhyChooseUsItemFormGroup = FormGroup<{
  iconKey: FormControl<WhyChooseUsIconKey>;
  titleAr: FormControl<string>;
  titleEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

type SiteSettingsFormGroup = FormGroup<{
  heroHeadlineAr: FormControl<string>;
  heroHeadlineEn: FormControl<string>;
  heroSubtitleAr: FormControl<string>;
  heroSubtitleEn: FormControl<string>;
  heroCtaAr: FormControl<string>;
  heroCtaEn: FormControl<string>;
  aboutTextAr: FormControl<string>;
  aboutTextEn: FormControl<string>;
  whyTitleAr: FormControl<string>;
  whyTitleEn: FormControl<string>;
  whyChooseUsItems: FormArray<WhyChooseUsItemFormGroup>;
  footerTextAr: FormControl<string>;
  footerTextEn: FormControl<string>;
  phone: FormControl<string>;
  whatsappNumber: FormControl<string>;
  instagramUrl: FormControl<string>;
  facebookUrl: FormControl<string>;
  addressAr: FormControl<string>;
  addressEn: FormControl<string>;
  googleMapsUrl: FormControl<string>;
}>;

@Component({
  selector: 'app-site-settings-form',
  imports: [ReactiveFormsModule, TranslatePipe, LoadingIndicator, ErrorState, ImageUploadField],
  templateUrl: './site-settings-form.html',
  styleUrl: './site-settings-form.scss',
})
export class SiteSettingsForm {
  readonly iconOptions = ICON_OPTIONS;

  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  // `buildWhyChooseUsItemGroup()` below stays a plain method (not a field initializer) —
  // methods only run when called, so they carry no such hazard on their own; the hazard is
  // specifically the `readonly form = ...` field initializer calling it four times at
  // field-initialization time.
  readonly form: SiteSettingsFormGroup;

  readonly status = signal<SiteSettingsFormStatus>('loading');
  readonly settings = signal<SiteSettingsAdmin | null>(null);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly heroImageUploading = signal(false);
  readonly heroImageErrorKey = signal<string | null>(null);
  readonly aboutImageUploading = signal(false);
  readonly aboutImageErrorKey = signal<string | null>(null);

  private whyChooseUsItemIds: string[] = [];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly siteSettingsService: SiteSettingsAdminService,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      heroHeadlineAr: [''],
      heroHeadlineEn: [''],
      heroSubtitleAr: [''],
      heroSubtitleEn: [''],
      heroCtaAr: [''],
      heroCtaEn: [''],
      aboutTextAr: [''],
      aboutTextEn: [''],
      whyTitleAr: [''],
      whyTitleEn: [''],
      whyChooseUsItems: this.formBuilder.array([
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
        this.buildWhyChooseUsItemGroup(),
      ]),
      footerTextAr: [''],
      footerTextEn: [''],
      phone: ['', Validators.pattern(/^[+0-9 ()-]{6,20}$/)],
      whatsappNumber: ['', Validators.pattern(/^[+0-9 ()-]{6,20}$/)],
      instagramUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
      facebookUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
      addressAr: [''],
      addressEn: [''],
      googleMapsUrl: ['', Validators.pattern(/^https?:\/\/.+$/)],
    });

    this.siteSettingsService
      .getAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  get whyChooseUsItemsArray() {
    return this.form.controls.whyChooseUsItems;
  }

  /** Backend validation message for a why-choose-us item's titleAr/titleEn, if any. */
  whyItemFieldError(index: number, property: 'titleAr' | 'titleEn'): string | undefined {
    return this.fieldErrors()[`whyChooseUsItems[${index}].${property}`];
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveSuccess.set(false);
    this.errorKey.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload: SiteSettingsUpdatePayload = {
      heroHeadlineAr: raw.heroHeadlineAr || null,
      heroHeadlineEn: raw.heroHeadlineEn || null,
      heroSubtitleAr: raw.heroSubtitleAr || null,
      heroSubtitleEn: raw.heroSubtitleEn || null,
      heroCtaAr: raw.heroCtaAr || null,
      heroCtaEn: raw.heroCtaEn || null,
      aboutTextAr: raw.aboutTextAr || null,
      aboutTextEn: raw.aboutTextEn || null,
      whyTitleAr: raw.whyTitleAr || null,
      whyTitleEn: raw.whyTitleEn || null,
      whyChooseUsItems: raw.whyChooseUsItems.map((item, index) => ({
        id: this.whyChooseUsItemIds[index],
        iconKey: item.iconKey as WhyChooseUsIconKey,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        descriptionAr: item.descriptionAr || null,
        descriptionEn: item.descriptionEn || null,
        displayOrder: index,
      })),
      footerTextAr: raw.footerTextAr || null,
      footerTextEn: raw.footerTextEn || null,
      phone: raw.phone || null,
      whatsappNumber: raw.whatsappNumber || null,
      instagramUrl: raw.instagramUrl || null,
      facebookUrl: raw.facebookUrl || null,
      addressAr: raw.addressAr || null,
      addressEn: raw.addressEn || null,
      googleMapsUrl: raw.googleMapsUrl || null,
    };

    this.siteSettingsService.update(payload).subscribe({
      next: (settings) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        this.applySettings(settings);
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  onHeroImageSelected(file: File): void {
    this.heroImageUploading.set(true);
    this.heroImageErrorKey.set(null);
    this.siteSettingsService.uploadHeroImage(file).subscribe({
      next: (settings) => {
        this.heroImageUploading.set(false);
        this.applySettings(settings);
      },
      error: () => {
        this.heroImageUploading.set(false);
        this.heroImageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  onAboutImageSelected(file: File): void {
    this.aboutImageUploading.set(true);
    this.aboutImageErrorKey.set(null);
    this.siteSettingsService.uploadAboutImage(file).subscribe({
      next: (settings) => {
        this.aboutImageUploading.set(false);
        this.applySettings(settings);
      },
      error: () => {
        this.aboutImageUploading.set(false);
        this.aboutImageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  private applySettings(settings: SiteSettingsAdmin): void {
    this.settings.set(settings);
    this.whyChooseUsItemIds = settings.whyChooseUsItems.map((item) => item.id);

    this.form.patchValue({
      heroHeadlineAr: settings.heroHeadlineAr ?? '',
      heroHeadlineEn: settings.heroHeadlineEn ?? '',
      heroSubtitleAr: settings.heroSubtitleAr ?? '',
      heroSubtitleEn: settings.heroSubtitleEn ?? '',
      heroCtaAr: settings.heroCtaAr ?? '',
      heroCtaEn: settings.heroCtaEn ?? '',
      aboutTextAr: settings.aboutTextAr ?? '',
      aboutTextEn: settings.aboutTextEn ?? '',
      whyTitleAr: settings.whyTitleAr ?? '',
      whyTitleEn: settings.whyTitleEn ?? '',
      footerTextAr: settings.footerTextAr ?? '',
      footerTextEn: settings.footerTextEn ?? '',
      phone: settings.phone ?? '',
      whatsappNumber: settings.whatsappNumber ?? '',
      instagramUrl: settings.instagramUrl ?? '',
      facebookUrl: settings.facebookUrl ?? '',
      addressAr: settings.addressAr ?? '',
      addressEn: settings.addressEn ?? '',
      googleMapsUrl: settings.googleMapsUrl ?? '',
    });

    settings.whyChooseUsItems.forEach((item, index) => {
      this.whyChooseUsItemsArray.at(index)?.patchValue({
        iconKey: item.iconKey,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        descriptionAr: item.descriptionAr ?? '',
        descriptionEn: item.descriptionEn ?? '',
      });
    });
  }

  private buildWhyChooseUsItemGroup() {
    return this.formBuilder.nonNullable.group({
      iconKey: this.formBuilder.nonNullable.control<WhyChooseUsIconKey>('QUALITY', Validators.required),
      titleAr: ['', Validators.required],
      titleEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });
  }

  // Field names the template actually renders a `site-settings-form__field-error` span for.
  // Keep in sync with site-settings-form.html. Spring names nested FormArray item fields as
  // `whyChooseUsItems[<index>].<property>` (from MethodArgumentNotValidException's
  // BindingResult), which is why that case needs a pattern rather than a literal set.
  private static readonly RENDERED_SIMPLE_FIELDS = new Set([
    'phone',
    'whatsappNumber',
    'instagramUrl',
    'facebookUrl',
    'googleMapsUrl',
  ]);
  private static readonly RENDERED_WHY_ITEM_FIELD = /^whyChooseUsItems\[\d+\]\.(titleAr|titleEn)$/;

  private hasRenderTarget(field: string): boolean {
    return (
      SiteSettingsForm.RENDERED_SIMPLE_FIELDS.has(field) ||
      SiteSettingsForm.RENDERED_WHY_ITEM_FIELD.test(field)
    );
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const apiError = (err as { error?: ApiError })?.error;
    if (apiError?.code === 'VALIDATION_FAILED') {
      const map: Record<string, string> = {};
      let hasRenderedField = false;
      for (const fieldError of apiError.fieldErrors) {
        map[fieldError.field] = fieldError.message;
        if (this.hasRenderTarget(fieldError.field)) {
          hasRenderedField = true;
        }
      }
      this.fieldErrors.set(map);
      // Still populate fieldErrors above for whichever fields do have a rendering target —
      // but if NONE of the returned fields are ever displayed anywhere in the template, the
      // failure would otherwise be completely silent, so surface the generic banner too.
      if (!hasRenderedField) {
        this.errorKey.set('admin.common.unexpectedError');
      }
      return;
    }
    this.errorKey.set('admin.common.unexpectedError');
  }
}
