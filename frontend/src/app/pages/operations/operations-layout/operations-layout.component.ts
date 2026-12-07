import { Component, computed, inject, Signal, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { RoleMappingService, SidebarButton, sidebarButtonsList } from 'core';
import { MenuOptionCardComponent } from 'shared';

@Component({
  selector: 'app-operations-layout',
  standalone: true,
  imports: [MenuOptionCardComponent, TranslateModule],
  template: `
    <div
      class="mx-auto flex max-w-5xl flex-col items-center gap-8 px-6 py-10 text-primary-700"
    >
      <div class="text-center">
        <h1 class="text-3xl font-bold">{{ 'operations.title' | translate }}</h1>
        <p class="mt-2 text-base text-gray-600">
          {{ 'operations.subtitle' | translate }}
        </p>
      </div>

      <div class="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        @for (menuItem of filteredMenuItems(); track menuItem.route) {
          <app-menu-option-card
            [title]="menuItem.label | translate"
            [subtitle]="menuItem.description | translate"
            [icon]="menuItem.icon"
            [buttonLabel]="'operations.cta-button' | translate"
            (buttonClicked)="navigateTo(menuItem.route)"
          ></app-menu-option-card>
        }
      </div>
    </div>
  `,
})
export class OperationsLayoutComponent {
  private router = inject(Router);
  private activeRoute = inject(ActivatedRoute);
  private roleMappingService = inject(RoleMappingService);

  private menuItems: Signal<SidebarButton[]> = signal(
    sidebarButtonsList['operations'] ?? [],
  );

  protected filteredMenuItems = computed(() =>
    this.menuItems().filter((item) =>
      this.roleMappingService.userHasRole(item.role),
    ),
  );

  protected navigateTo(route: string): void {
    const slug = route.replace(/^operations\//, '');
    this.router.navigate([slug], { relativeTo: this.activeRoute });
  }
}
