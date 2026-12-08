import { Component, ElementRef, ViewChild, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  readonly message = input.required<string>();
  readonly confirmLabelKey = input<string>('admin.common.confirm');
  readonly cancelLabelKey = input<string>('admin.common.cancel');

  readonly confirmed = output<void>();

  @ViewChild('dialogEl') private readonly dialogEl!: ElementRef<HTMLDialogElement>;

  open(): void {
    this.dialogEl.nativeElement.showModal();
  }

  close(): void {
    this.dialogEl.nativeElement.close();
  }

  onConfirm(): void {
    this.close();
    this.confirmed.emit();
  }
}
