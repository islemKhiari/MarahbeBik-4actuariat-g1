import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private snackBar = inject(MatSnackBar);

  success(message: string, duration = 3500): void {
    this.open(message, 'mb-snackbar-success', duration);
  }

  error(message: string, duration = 5000): void {
    this.open(message, 'mb-snackbar-error', duration);
  }

  info(message: string, duration = 3500): void {
    this.open(message, 'mb-snackbar-info', duration);
  }

  warning(message: string, duration = 4500): void {
    this.open(message, 'mb-snackbar-warning', duration);
  }

  private open(message: string, panelClass: string, duration: number): void {
    this.snackBar.open(message, 'Fermer', {
      duration,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: [panelClass],
    });
  }
}
