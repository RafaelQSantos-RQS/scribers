import { Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

import { SaveStateService } from '../save-state';

@Component({
  imports: [TranslocoDirective],
  selector: 'app-save-indicator',
  styleUrl: './save-indicator.css',
  templateUrl: './save-indicator.html',
})
export class SaveIndicator {
  readonly saveState = inject(SaveStateService);
}
