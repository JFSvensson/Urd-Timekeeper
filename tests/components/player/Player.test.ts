/// <reference types="jest" />
import { Player } from '../../../src/components/player/Player';
import { AudioService } from '../../../src/services/AudioService';
import { SessionType } from '../../../src/components/urd-timer/UrdSessionType';

// Mock the ?raw and ?inline imports
jest.mock('../../../src/components/player/Player.html?raw', () => {
  return `<div class="player">
    <div class="player-controls">
      <button id="mute-toggle" class="player-btn" title="Ljud på/av">
        <span id="mute-icon">🔊</span>
      </button>
      <label class="volume-wrapper" for="volume-slider">
        <input type="range" id="volume-slider" min="0" max="100" value="50" class="volume-slider" title="Volym" />
      </label>
      <button id="ambient-toggle" class="player-btn" title="Bakgrundsljud på/av">
        <span id="ambient-icon">🎵</span>
      </button>
    </div>
    <section>
      <form id="youtube-form">
        <input id="youtube-url" type="url" />
        <input id="youtube-title" type="text" />
        <fieldset><div id="youtube-category-checkboxes"></div></fieldset>
        <button id="save-youtube-clip" type="button"></button>
      </form>
      <form id="youtube-category-form">
        <input id="youtube-new-category" type="text" />
      </form>
      <p id="youtube-status"></p>
      <p id="youtube-library-empty"></p>
      <div id="youtube-library-list"></div>
      <div id="youtube-player-container" hidden>
        <iframe id="youtube-player"></iframe>
        <a id="youtube-open-link" hidden></a>
      </div>
    </section>
  </div>`;
});
jest.mock('../../../src/components/player/Player.css?inline', () => '.player {}');

class MockAudioService implements AudioService {
  private muted = false;
  playNotification = jest.fn((_sessionType: SessionType) => {});
  playAmbient = jest.fn();
  stopAmbient = jest.fn();
  setVolume = jest.fn();
  setMuted = jest.fn((m: boolean) => {
    this.muted = m;
  });
  isMuted = jest.fn(() => this.muted);
}

// Register the custom element once
if (!customElements.get('urd-player')) {
  customElements.define('urd-player', Player);
}

// Mock CSSStyleSheet.replace for jsdom compatibility
if (typeof CSSStyleSheet.prototype.replace === 'undefined') {
  CSSStyleSheet.prototype.replace = jest.fn().mockResolvedValue(undefined);
}

describe('Player', () => {
  let player: Player;
  let mockAudio: MockAudioService;

  beforeEach(async () => {
    localStorage.clear();
    mockAudio = new MockAudioService();
    player = new Player();
    document.body.appendChild(player);

    // Wait for connectedCallback to complete
    await new Promise((r) => setTimeout(r, 0));

    player.setAudioService(mockAudio);
  });

  afterEach(() => {
    document.body.removeChild(player);
  });

  test('should render shadow DOM', () => {
    expect(player.shadowRoot).toBeTruthy();
    expect(player.shadowRoot?.querySelector('#mute-toggle')).toBeTruthy();
    expect(player.shadowRoot?.querySelector('#volume-slider')).toBeTruthy();
    expect(player.shadowRoot?.querySelector('#ambient-toggle')).toBeTruthy();
    expect(player.shadowRoot?.querySelector('#youtube-form')).toBeTruthy();
  });

  test('loads a YouTube video and retains its playlist', () => {
    const urlInput = player.shadowRoot?.querySelector('#youtube-url') as HTMLInputElement;
    const form = player.shadowRoot?.querySelector('#youtube-form') as HTMLFormElement;
    const event = new Event('submit', { bubbles: true, cancelable: true });

    urlInput.value =
      'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2';
    form.dispatchEvent(event);

    const iframe = player.shadowRoot?.querySelector('#youtube-player') as HTMLIFrameElement;
    const embedUrl = new URL(iframe.src);
    expect(event.defaultPrevented).toBe(true);
    expect(embedUrl.hostname).toBe('www.youtube-nocookie.com');
    expect(embedUrl.pathname).toBe('/embed/lMmLHchT4Ho');
    expect(embedUrl.searchParams.get('list')).toBe('PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2');
    expect(
      player.shadowRoot?.querySelector('#youtube-player-container')?.hasAttribute('hidden')
    ).toBe(false);
    expect(player.shadowRoot?.querySelector('#youtube-status')?.textContent).toBe(
      'YouTube-klippet laddas.'
    );
  });

  test('rejects non-YouTube URLs without loading an iframe', () => {
    const urlInput = player.shadowRoot?.querySelector('#youtube-url') as HTMLInputElement;
    const form = player.shadowRoot?.querySelector('#youtube-form') as HTMLFormElement;

    urlInput.value = 'https://example.com/watch?v=lMmLHchT4Ho';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(player.shadowRoot?.querySelector('#youtube-player')?.getAttribute('src')).toBeNull();
    expect(player.shadowRoot?.querySelector('#youtube-status')?.textContent).toBe(
      'Ange en giltig YouTube-videolänk.'
    );
  });

  test('saves a YouTube clip in multiple selected categories', () => {
    const urlInput = player.shadowRoot?.querySelector('#youtube-url') as HTMLInputElement;
    const titleInput = player.shadowRoot?.querySelector('#youtube-title') as HTMLInputElement;
    const form = player.shadowRoot?.querySelector('#youtube-form') as HTMLFormElement;
    const saveButton = player.shadowRoot?.querySelector('#save-youtube-clip') as HTMLButtonElement;

    urlInput.value = 'https://youtu.be/abcdefghijk';
    titleInput.value = 'Fokusklipp';
    const focusCategoryInput = player.shadowRoot?.querySelector(
      'input[name="youtube-category"][value="Fokus"]'
    ) as HTMLInputElement;
    const harryPotterCategoryInput = player.shadowRoot?.querySelector(
      'input[name="youtube-category"][value="Harry Potter"]'
    ) as HTMLInputElement;
    focusCategoryInput.checked = true;
    harryPotterCategoryInput.checked = true;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    saveButton.click();

    const library = player.shadowRoot?.querySelector('#youtube-library-list');
    expect(library?.querySelectorAll('details')).toHaveLength(15);
    expect(library?.textContent).toContain('Fokusklipp');
    const categoryDetails = Array.from(library?.querySelectorAll('details') ?? []);
    const focusCategory = categoryDetails.find((details) =>
      details.querySelector('summary')?.textContent?.startsWith('Fokus (')
    );
    const harryPotterCategory = categoryDetails.find((details) =>
      details.querySelector('summary')?.textContent?.startsWith('Harry Potter (')
    );
    expect(focusCategory?.textContent).toContain('Fokusklipp');
    expect(harryPotterCategory?.textContent).toContain('Fokusklipp');
    expect(player.shadowRoot?.querySelector('#youtube-status')?.textContent).toBe(
      'Klippet sparades i biblioteket.'
    );
  });

  test('marks built-in playlist clips as presets rather than removable user clips', () => {
    const library = player.shadowRoot?.querySelector('#youtube-library-list');
    const presetClip = library?.querySelector('button[aria-label^="Spela harry potter lofi"]');

    expect(library?.querySelectorAll('details')).toHaveLength(15);
    expect(presetClip?.parentElement?.textContent).toContain('Förvalt klipp');
    expect(presetClip?.parentElement?.querySelector('button[aria-label^="Ta bort"]')).toBeNull();
  });

  test('creates a custom category', () => {
    const input = player.shadowRoot?.querySelector('#youtube-new-category') as HTMLInputElement;
    const form = player.shadowRoot?.querySelector('#youtube-category-form') as HTMLFormElement;

    input.value = 'Studiero';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(
      player.shadowRoot?.querySelector('input[name="youtube-category"][value="Studiero"]')
    ).toBeTruthy();
    expect(player.shadowRoot?.querySelector('#youtube-library-list')?.textContent).toContain(
      'Studiero (0)'
    );
  });

  test('should toggle mute on button click', () => {
    const muteBtn = player.shadowRoot?.querySelector('#mute-toggle') as HTMLButtonElement;
    muteBtn.click();

    expect(mockAudio.setMuted).toHaveBeenCalledWith(true);
  });

  test('should update mute icon when muted', () => {
    const muteBtn = player.shadowRoot?.querySelector('#mute-toggle') as HTMLButtonElement;
    muteBtn.click();

    const icon = player.shadowRoot?.querySelector('#mute-icon') as HTMLSpanElement;
    expect(icon.textContent).toBe('🔇');
  });

  test('should unmute on second click', () => {
    const muteBtn = player.shadowRoot?.querySelector('#mute-toggle') as HTMLButtonElement;
    muteBtn.click(); // mute
    muteBtn.click(); // unmute

    expect(mockAudio.setMuted).toHaveBeenCalledTimes(2);
    expect(mockAudio.setMuted).toHaveBeenLastCalledWith(false);
  });

  test('should update volume via slider', () => {
    const slider = player.shadowRoot?.querySelector('#volume-slider') as HTMLInputElement;
    slider.value = '80';
    slider.dispatchEvent(new Event('input'));

    expect(mockAudio.setVolume).toHaveBeenCalledWith(0.8);
  });

  test('should toggle ambient sound', () => {
    const ambientBtn = player.shadowRoot?.querySelector('#ambient-toggle') as HTMLButtonElement;
    ambientBtn.click();

    expect(mockAudio.playAmbient).toHaveBeenCalledTimes(1);
  });

  test('should stop ambient on second click', () => {
    const ambientBtn = player.shadowRoot?.querySelector('#ambient-toggle') as HTMLButtonElement;
    ambientBtn.click(); // start
    ambientBtn.click(); // stop

    expect(mockAudio.playAmbient).toHaveBeenCalledTimes(1);
    expect(mockAudio.stopAmbient).toHaveBeenCalledTimes(1);
  });

  test('should not toggle ambient when muted', () => {
    // Mute first
    mockAudio.setMuted(true);

    const ambientBtn = player.shadowRoot?.querySelector('#ambient-toggle') as HTMLButtonElement;
    ambientBtn.click();

    expect(mockAudio.playAmbient).not.toHaveBeenCalled();
  });

  test('should sync UI when audioService is set', () => {
    // Already set in beforeEach, mute icon should show unmuted
    const icon = player.shadowRoot?.querySelector('#mute-icon') as HTMLSpanElement;
    expect(icon.textContent).toBe('🔊');
  });
});
