import { Component, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly isLoading = signal(true);

  private routeReady = false;
  private minimumLoadingTimeElapsed = false;

  ngOnInit(): void {
    window.setTimeout(() => {
      this.minimumLoadingTimeElapsed = true;
      this.hideLoaderWhenReady();
    }, 2000);
  }

  onRouteActivated(): void {
    this.routeReady = true;
    this.hideLoaderWhenReady();
  }

  private hideLoaderWhenReady(): void {
    if (this.routeReady && this.minimumLoadingTimeElapsed) {
      this.isLoading.set(false);
    }
  }
}
