import { Component, input } from '@angular/core';

export type IconName =
  | 'quality'
  | 'variety'
  | 'detail'
  | 'speed'
  | 'phone'
  | 'whatsapp'
  | 'instagram'
  | 'facebook'
  | 'location';

@Component({
  selector: 'app-icon',
  imports: [],
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
})
export class Icon {
  readonly name = input.required<IconName>();
}
