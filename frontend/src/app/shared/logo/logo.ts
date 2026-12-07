import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * No official logo asset has been supplied yet (see public/branding/README.md).
 * Renders a plain text wordmark in the meantime — swap for an <img> once the
 * real logo file is provided, without altering surrounding layout/spacing.
 */
@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
})
export class Logo {}
