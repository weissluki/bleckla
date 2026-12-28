import { Injectable, signal } from '@angular/core';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

@Injectable({ providedIn: 'root' })
export class PwaInstall {
  readonly canInstall = signal(false);
  readonly showIosInstructions = signal(false);
  readonly isIos = signal(false);

  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  constructor() {
    if (this.isRunningAsApp()) {
      return;
    }

    this.isIos.set(this.detectIos());

    window.addEventListener('beforeinstallprompt', (event: Event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.canInstall.set(true);
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.canInstall.set(false);
      this.showIosInstructions.set(false);
    });

    if (this.isIos()) {
      this.canInstall.set(true);
    }
  }

  isRunningAsApp(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: fullscreen)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  }

  async install(): Promise<void> {
    if (!this.deferredPrompt) {
      this.showIosInstructions.set(true);
      return;
    }

    await this.deferredPrompt.prompt();
    const choice = await this.deferredPrompt.userChoice;

    if (choice.outcome === 'accepted') {
      this.canInstall.set(false);
    }
    this.deferredPrompt = null;
  }

  dismissIosInstructions(): void {
    this.showIosInstructions.set(false);
  }

  private detectIos(): boolean {
    const navigatorWithTouch = navigator as Navigator & { userAgentData?: { platform?: string } };
    const isAppleDevice = /iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return isAppleDevice && !navigatorWithTouch.userAgentData;
  }
}
