import { AudioService } from '../../services/AudioService';
import { StorageService } from '../../services/StorageService';
import { BrowserStorageService } from '../../services/BrowserStorageService';
import {
  YouTubeClipLibraryItem,
  YouTubeClipLibraryService,
} from '../../services/YouTubeClipLibraryService';
import {
  createYouTubeEmbedUrl,
  parseYouTubeClipUrl,
  YouTubeClip,
} from '../../services/YouTubeClipService';
import htmlContent from './Player.html?raw';
import styles from './Player.css?inline';

export class Player extends HTMLElement {
  private readonly clipLibraryService: YouTubeClipLibraryService;
  private audioService: AudioService | null = null;
  private muteButton: HTMLButtonElement | null = null;
  private muteIcon: HTMLSpanElement | null = null;
  private volumeSlider: HTMLInputElement | null = null;
  private ambientButton: HTMLButtonElement | null = null;
  private ambientIcon: HTMLSpanElement | null = null;
  private ambientPlaying: boolean = false;
  private youtubeForm: HTMLFormElement | null = null;
  private youtubeUrlInput: HTMLInputElement | null = null;
  private youtubeTitleInput: HTMLInputElement | null = null;
  private saveYouTubeClipButton: HTMLButtonElement | null = null;
  private youtubeCategoryCheckboxes: HTMLElement | null = null;
  private youtubeCategoryForm: HTMLFormElement | null = null;
  private youtubeNewCategoryInput: HTMLInputElement | null = null;
  private youtubeStatus: HTMLElement | null = null;
  private youtubePlayerContainer: HTMLElement | null = null;
  private youtubePlayer: HTMLIFrameElement | null = null;
  private youtubeOpenLink: HTMLAnchorElement | null = null;
  private youtubeLibraryEmpty: HTMLElement | null = null;
  private youtubeLibraryList: HTMLElement | null = null;

  constructor(storageService: StorageService = new BrowserStorageService()) {
    super();
    this.clipLibraryService = new YouTubeClipLibraryService(storageService);
  }

  async connectedCallback(): Promise<void> {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
    }
    await this.render();
    this.initializeElements();
    this.renderCategories();
    this.renderClipLibrary();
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
    this.youtubeTitleInput = this.shadowRoot.querySelector('#youtube-title');
    this.saveYouTubeClipButton = this.shadowRoot.querySelector('#save-youtube-clip');
    this.youtubeCategoryCheckboxes = this.shadowRoot.querySelector('#youtube-category-checkboxes');
    this.youtubeCategoryForm = this.shadowRoot.querySelector('#youtube-category-form');
    this.youtubeNewCategoryInput = this.shadowRoot.querySelector('#youtube-new-category');
    this.youtubeStatus = this.shadowRoot.querySelector('#youtube-status');
    this.youtubePlayerContainer = this.shadowRoot.querySelector('#youtube-player-container');
    this.youtubePlayer = this.shadowRoot.querySelector('#youtube-player');
    this.youtubeOpenLink = this.shadowRoot.querySelector('#youtube-open-link');
    this.youtubeLibraryEmpty = this.shadowRoot.querySelector('#youtube-library-empty');
    this.youtubeLibraryList = this.shadowRoot.querySelector('#youtube-library-list');
  }

  private addEventListeners(): void {
    this.muteButton?.addEventListener('click', () => this.toggleMute());
    this.volumeSlider?.addEventListener('input', (e) => this.onVolumeChange(e));
    this.ambientButton?.addEventListener('click', () => this.toggleAmbient());
    this.youtubeForm?.addEventListener('submit', (event) => this.playYouTubeClip(event));
    this.saveYouTubeClipButton?.addEventListener('click', () => this.saveYouTubeClip());
    this.youtubeCategoryForm?.addEventListener('submit', (event) => this.addYouTubeCategory(event));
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

    this.loadYouTubeClip(clip, url);
  }

  private loadYouTubeClip(clip: YouTubeClip, url: string): void {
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

  private saveYouTubeClip(): void {
    const url = this.youtubeUrlInput?.value.trim() ?? '';
    const title = this.youtubeTitleInput?.value.trim() ?? '';
    const clip = parseYouTubeClipUrl(url);
    const categories = this.getSelectedCategories();

    if (!this.youtubeStatus) {
      throw new Error('YouTube-spelarens statusfält kunde inte initieras.');
    }

    if (!clip) {
      this.youtubeStatus.textContent = 'Ange en giltig YouTube-videolänk innan du sparar.';
      return;
    }
    if (!title) {
      this.youtubeStatus.textContent = 'Ange ett namn på klippet innan du sparar.';
      this.youtubeTitleInput?.focus();
      return;
    }
    if (categories.length === 0) {
      this.youtubeStatus.textContent = 'Välj minst en kategori för klippet.';
      this.youtubeCategoryCheckboxes?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }

    const result = this.clipLibraryService.saveClip(title, url, categories);
    this.renderCategories();
    this.renderClipLibrary();
    this.youtubeStatus.textContent =
      result === 'added'
        ? 'Klippet sparades i biblioteket.'
        : 'Klippet fanns redan; dess titel, länk och kategorier uppdaterades.';
  }

  private addYouTubeCategory(event: Event): void {
    event.preventDefault();
    const name = this.youtubeNewCategoryInput?.value.trim() ?? '';
    if (!this.youtubeStatus) {
      throw new Error('YouTube-spelarens statusfält kunde inte initieras.');
    }
    if (!name) {
      this.youtubeStatus.textContent = 'Ange ett namn på den nya kategorin.';
      this.youtubeNewCategoryInput?.focus();
      return;
    }

    const wasExisting = this.clipLibraryService
      .getLibrary()
      .categories.some((category) => category.toLocaleLowerCase() === name.toLocaleLowerCase());
    this.clipLibraryService.addCategory(name);
    if (this.youtubeNewCategoryInput) this.youtubeNewCategoryInput.value = '';
    this.renderCategories();
    this.renderClipLibrary();
    this.youtubeStatus.textContent = wasExisting
      ? 'Kategorin finns redan.'
      : `Kategorin ${name} lades till.`;
  }

  private getSelectedCategories(): string[] {
    return Array.from(
      this.youtubeCategoryCheckboxes?.querySelectorAll<HTMLInputElement>(
        'input[name="youtube-category"]:checked'
      ) ?? []
    ).map((input) => input.value);
  }

  private renderCategories(): void {
    if (!this.youtubeCategoryCheckboxes) {
      throw new Error('YouTube-kategoriernas gränssnitt kunde inte initieras.');
    }

    const categories = this.clipLibraryService.getLibrary().categories;
    const selected = new Set(this.getSelectedCategories());
    this.youtubeCategoryCheckboxes.replaceChildren();

    categories.forEach((category, index) => {
      const label = document.createElement('label');
      label.className = 'youtube-category-option';
      label.htmlFor = `youtube-category-${index}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = label.htmlFor;
      checkbox.name = 'youtube-category';
      checkbox.value = category;
      checkbox.checked = selected.has(category);

      const text = document.createElement('span');
      text.textContent = category;
      label.append(checkbox, text);
      this.youtubeCategoryCheckboxes?.append(label);
    });
  }

  private renderClipLibrary(): void {
    if (!this.youtubeLibraryEmpty || !this.youtubeLibraryList) {
      throw new Error('YouTube-klippbibliotekets gränssnitt kunde inte initieras.');
    }

    const library = this.clipLibraryService.getLibrary();
    this.youtubeLibraryEmpty.hidden = library.clips.length > 0;
    this.youtubeLibraryList.replaceChildren();

    for (const category of library.categories) {
      const clips = library.clips
        .filter((clip) => clip.categories.includes(category))
        .sort((left, right) => left.title.localeCompare(right.title, 'sv'));
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `${category} (${clips.length})`;
      details.append(summary);

      if (clips.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.textContent = 'Inga klipp i den här kategorin ännu.';
        details.append(emptyMessage);
      } else {
        const list = document.createElement('ul');
        for (const clip of clips) {
          list.append(this.createClipListItem(clip));
        }
        details.append(list);
      }

      this.youtubeLibraryList.append(details);
    }
  }

  private createClipListItem(clip: YouTubeClipLibraryItem): HTMLLIElement {
    const item = document.createElement('li');
    const title = document.createElement('span');
    title.className = 'youtube-clip-title';
    title.textContent = clip.title;

    const playButton = document.createElement('button');
    playButton.type = 'button';
    playButton.className = 'library-play-button';
    playButton.textContent = 'Spela';
    playButton.setAttribute('aria-label', `Spela ${clip.title}`);
    playButton.addEventListener('click', () => this.loadYouTubeClip(clip, clip.url));

    if (clip.isBuiltIn) {
      const badge = document.createElement('span');
      badge.className = 'youtube-clip-badge';
      badge.textContent = 'Förvalt klipp';
      item.append(title, badge, playButton);
    } else {
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.textContent = 'Ta bort';
      removeButton.setAttribute('aria-label', `Ta bort ${clip.title} från biblioteket`);
      removeButton.addEventListener('click', () => {
        if (!this.clipLibraryService.removeClip(clip.videoId)) {
          throw new Error(`Saved YouTube clip ${clip.videoId} could not be removed.`);
        }
        this.renderClipLibrary();
        if (this.youtubeStatus) this.youtubeStatus.textContent = `${clip.title} togs bort.`;
      });

      item.append(title, playButton, removeButton);
    }
    return item;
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
