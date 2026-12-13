import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * The official SHAMS logo (public/branding/logo.png) followed by the text
 * wordmark, which gives the home link its accessible name.
 */
@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
})
export class Logo {}
