<script lang="ts">
  // Slider drawn like the game's Settings sliders: ink-outlined pill, orange
  // fill on cream, round gold thumb with a sticker edge. No native input, so it
  // looks the same everywhere. Large touch area, full keyboard + screen reader.
  interface Props {
    value: number; // 0..1
    label: string;
    valueText?: string;
    step?: number; // fraction of the whole range per arrow press
    disabled?: boolean;
    onchange: (v: number) => void; // fires while dragging and on key presses
    oncommit?: (v: number) => void; // fires once when a drag ends or a key is pressed
  }
  let { value, label, valueText, step = 0.05, disabled = false, onchange, oncommit }: Props = $props();

  let el: HTMLDivElement | undefined;
  let dragging = $state(false);
  let dragValue = $state(0);
  const shown = $derived(Math.min(1, Math.max(0, dragging ? dragValue : value)));

  function fromEvent(e: PointerEvent): number {
    const r = el!.getBoundingClientRect();
    const pad = 13; // half the thumb, so the thumb stays inside the track ends
    return Math.min(1, Math.max(0, (e.clientX - r.left - pad) / Math.max(1, r.width - pad * 2)));
  }

  function down(e: PointerEvent) {
    if (disabled || e.button > 0) return;
    el!.setPointerCapture(e.pointerId);
    dragging = true;
    dragValue = fromEvent(e);
    onchange(dragValue);
    el!.focus({ preventScroll: true });
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    dragValue = fromEvent(e);
    onchange(dragValue);
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    oncommit?.(dragValue);
  }
  function key(e: KeyboardEvent) {
    if (disabled) return;
    const k = e.key;
    let next = value;
    if (k === 'ArrowRight' || k === 'ArrowUp') next += step;
    else if (k === 'ArrowLeft' || k === 'ArrowDown') next -= step;
    else if (k === 'PageUp') next += step * 4;
    else if (k === 'PageDown') next -= step * 4;
    else if (k === 'Home') next = 0;
    else if (k === 'End') next = 1;
    else return;
    e.preventDefault();
    next = Math.min(1, Math.max(0, next));
    onchange(next);
    oncommit?.(next);
  }
</script>

<div
  bind:this={el}
  class="gs"
  class:gs--off={disabled}
  role="slider"
  tabindex={disabled ? -1 : 0}
  aria-label={label}
  aria-orientation="horizontal"
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={Math.round(shown * 100)}
  aria-valuetext={valueText}
  aria-disabled={disabled}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onkeydown={key}
>
  <span class="gs-track" style:--fill={`calc(13px + (100% - 26px) * ${shown})`}></span>
  <span class="gs-thumb" style:left={`calc(13px + (100% - 26px) * ${shown})`}></span>
</div>

<style>
  .gs {
    position: relative;
    display: block;
    flex: 1 1 auto;
    min-width: 0;
    height: 44px;
    cursor: pointer;
    touch-action: pan-y;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    border-radius: 12px;
  }
  .gs--off { opacity: 0.5; cursor: default; }
  .gs:focus-visible { outline: 3px solid #4fb8f2; outline-offset: 1px; }
  .gs-track {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 16px;
    transform: translateY(-50%);
    box-sizing: border-box;
    border: 2px solid #14100c;
    border-radius: 999px;
    background: linear-gradient(90deg, #c35d24 var(--fill), #fff8e8 var(--fill));
  }
  .gs-thumb {
    position: absolute;
    top: 50%;
    width: 26px;
    height: 26px;
    box-sizing: border-box;
    transform: translate(-50%, -50%);
    border: 3px solid #14100c;
    border-radius: 50%;
    background: #facb54;
    box-shadow: 0 2px 0 #14100c;
  }
</style>
