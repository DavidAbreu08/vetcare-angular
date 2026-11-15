import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter, startWith } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { SidebarComponent } from './shared/sidebar/sidebar.component';
import { TopBarComponent } from './shared/top-bar/top-bar.component';
import { MatIconModule } from '@angular/material/icon';
import { NotificationComponent } from './shared/notification/notification.component';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    TopBarComponent,
    MatIconModule,
    NotificationComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit {
  isPublicPage = true;
  isSidebarCollapsed = false;
  private readonly destroyRef = inject(DestroyRef);
  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    translate: TranslateService,
  ) {
    translate.addLangs(['en', 'pt']);
    translate.setDefaultLang('pt');
  }
  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        startWith(null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        let route = this.route;
        this.isPublicPage = true;
        while (route) {
          if (route.snapshot.data['layout'] === 'authenticated')
            this.isPublicPage = false;
          if (!route.firstChild) break;
          route = route.firstChild;
        }
      });
  }
  onSidebarToggle(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }
}
