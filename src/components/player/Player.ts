import { AudioService } from '../../services/AudioService';
import { createYouTubeEmbedUrl, parseYouTubeClipUrl } from '../../services/YouTubeClipService';
import htmlContent from './Player.html?raw';
import styles from './Player.css?inline';

export class Player extends HTMLElement {
  private audioService: AudioService | null = null;
  private muteButton: HTMLButtonElement | null = null;
  private muteIcon: HTMLSpanElement | null = null;
  private volumeSlider: HTMLInputElement | null = null;
  private ambientButton: HTMLButtonElement | null = null;
  private ambientIcon: HTMLSpanElement | null = null;
  private ambientPlaying: boolean = false;
  private youtubeForm: HTMLFormElement | null = null;
  private youtubeUrlInput: HTMLInputElement | null = null;
  private youtubeStatus: HTMLElement | null = null;
  private youtubePlayerContainer: HTMLElement | null = null;
  private youtubePlayer: HTMLIFrameElement | null = null;
  private youtubeOpenLink: HTMLAnchorElement | null = null;

  async connectedCallback(): Promise<void> {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
    }
    await this.render();
    this.initializeElements();
    this.addEventListeners();
  }

  /**
   * Inject the AudioService after construction (called by parent component).
   */
  setAudioService(audioService: AudioService): void {
    this.audioService = audioService;
    this.syncUI();
  }

  private async render(): Promise<void> {
    if (!this.shadowRoot) return;
    const sheet = new CSSStyleSheet();
    await sheet.replace(styles);
    this.shadowRoot.adoptedStyleSheets = [sheet];
    this.shadowRoot.innerHTML = htmlContent;
  }

  private initializeElements(): void {
    if (!this.shadowRoot) return;
    this.muteButton = this.shadowRoot.querySelector('#mute-toggle');
    this.muteIcon = this.shadowRoot.querySelector('#mute-icon');
    this.volumeSlider = this.shadowRoot.querySelector('#volume-slider');
    this.ambientButton = this.shadowRoot.querySelector('#ambient-toggle');
    this.ambientIcon = this.shadowRoot.querySelector('#ambient-icon');
    this.youtubeForm = this.shadowRoot.querySelector('#youtube-form');
    this.youtubeUrlInput = this.shadowRoot.querySelector('#youtube-url');
    this.youtubeStatus = this.shadowRoot.querySelector('#youtube-status');
    this.youtubePlayerContainer = this.shadowRoot.querySelector('#youtube-player-container');
    this.youtubePlayer = this.shadowRoot.querySelector('#youtube-player');
    this.youtubeOpenLink = this.shadowRoot.querySelector('#youtube-open-link');
  }

  private addEventListeners(): void {
    this.muteButton?.addEventListener('click', () => this.toggleMute());
    this.volumeSlider?.addEventListener('input', (e) => this.onVolumeChange(e));
    this.ambientButton?.addEventListener('click', () => this.toggleAmbient());
    this.youtubeForm?.addEventListener('submit', (event) => this.playYouTubeClip(event));
  }

  private playYouTubeClip(event: Event): void {
    event.preventDefault();

    const url = this.youtubeUrlInput?.value.trim() ?? '';
    const clip = parseYouTubeClipUrl(url);
    if (!clip) {
      if (this.youtubeStatus) {
        this.youtubeStatus.textContent = 'Ange en giltig YouTube-videolänk.';
      }
      return;
    }

    if (
      !this.youtubeStatus ||
      !this.youtubePlayer ||
      !this.youtubePlayerContainer ||
      !this.youtubeOpenLink
    ) {
      throw new Error('YouTube-spelarens gränssnitt kunde inte initieras.');
    }

    this.youtubePlayer.src = createYouTubeEmbedUrl(clip);
    this.youtubePlayerContainer.hidden = false;
    this.youtubeOpenLink.href = url;
    this.youtubeOpenLink.hidden = false;
    this.youtubeStatus.textContent = 'YouTube-klippet laddas.';
  }

  private toggleMute(): void {
    if (!this.audioService) return;
    const newMuted = !this.audioService.isMuted();
    this.audioService.setMuted(newMuted);
    this.updateMuteUI(newMuted);

    if (newMuted && this.ambientPlaying) {
      this.ambientPlaying = false;
      this.updateAmbientUI();
    }
  }

  private onVolumeChange(e: Event): void {
    const value = parseInt((e.target as HTMLInputElement).value, 10);
    const volume = value / 100;
    this.audioService?.setVolume(volume);
  }

  private toggleAmbient(): void {
    if (!this.audioService) return;
    if (this.audioService.isMuted()) return;

    if (this.ambientPlaying) {
      this.audioService.stopAmbient();
    } else {
      this.audioService.playAmbient();
    }
    this.ambientPlaying = !this.ambientPlaying;
    this.updateAmbientUI();
  }

  private syncUI(): void {
    if (!this.audioService) return;
    this.updateMuteUI(this.audioService.isMuted());
  }

  private updateMuteUI(muted: boolean): void {
    if (this.muteIcon) {
      this.muteIcon.textContent = muted ? '🔇' : '🔊';
    }
    if (this.volumeSlider) {
      this.volumeSlider.classList.toggle('muted', muted);
    }
    this.muteButton?.setAttribute('aria-pressed', String(muted));
  }

  private updateAmbientUI(): void {
    if (this.ambientIcon) {
      this.ambientIcon.textContent = this.ambientPlaying ? '🎶' : '🎵';
    }
    this.ambientButton?.classList.toggle('active', this.ambientPlaying);
    this.ambientButton?.setAttribute('aria-pressed', String(this.ambientPlaying));
  }
}

if (!customElements.get('urd-player')) {
  customElements.define('urd-player', Player);
}
