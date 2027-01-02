import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import {
  IonApp,
  IonRouterOutlet,
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  MenuController,
} from '@ionic/angular/standalone';
import { filter } from 'rxjs';
import { AuthService } from '@app/core/services/auth';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [
    IonApp,
    IonRouterOutlet,
    IonMenu,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    RouterLink,
  ],
})
export class AppComponent {
  // the menu belongs to the signed-in part of the app
  menuEnabled = false;

  constructor(
    private menuController: MenuController,
    private authService: AuthService,
    private router: Router,
  ) {
    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd => event instanceof NavigationEnd,
        ),
      )
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.menuEnabled = ![
          '/login',
          '/register',
          '/verify-email',
          '/forgot-password',
          '/disclaimer',
        ].some((path) => url.startsWith(path));
      });
  }

  closeMenu() {
    this.menuController.close();
  }

  async logout() {
    await this.menuController.close();
    await this.authService.logout();
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
