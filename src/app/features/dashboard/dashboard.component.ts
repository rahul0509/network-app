import { Component, inject, computed } from '@angular/core';
import { AuthService } from '../../core/auth.service';

@Component({
  imports: [],
  selector: 'app-dashboard',
  styleUrl: './dashboard.component.scss',
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);
  readonly currentUser =  computed(() => this.authService.currentUser());

  logout(): void {
    this.authService.logout();
  }
}
