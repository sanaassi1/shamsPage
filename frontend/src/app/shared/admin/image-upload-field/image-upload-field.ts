import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-image-upload-field',
  imports: [TranslatePipe],
  templateUrl: './image-upload-field.html',
  styleUrl: './image-upload-field.scss',
})
export class ImageUploadField {
  readonly currentImageUrl = input<string | null>(null);
  readonly uploading = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly fileSelected = output<File>();

  readonly previewUrl = signal<string | null>(null);

  onFileChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) {
      return;
    }
    this.previewUrl.set(URL.createObjectURL(file));
    this.fileSelected.emit(file);
    target.value = '';
  }
}
