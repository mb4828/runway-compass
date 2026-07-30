/** Coordinates the Runway Bearing Compass page's state and interactions. */

import { CompassRenderer, normalizeBearing } from "./compass-renderer.js";

const ANIMATION_DURATION_MS = 420;
const INPUT_DEBOUNCE_MS = 350;

/** Manages the compass state, animation lifecycle, and user interactions. */
class RunwayCompass {
  /** Creates a controller from the page's interactive elements. */
  constructor({ canvas, headingInput, marker, northControl, northVane, readout }) {
    this.canvas = canvas;
    this.headingInput = headingInput;
    this.marker = marker;
    this.northControl = northControl;
    this.northVane = northVane;
    this.readout = readout;
    this.heading = normalizeBearing(Number(headingInput.value) || 0);
    this.shownHeading = this.heading;
    this.northOffset = 0;
    this.pointerBearing = null;
    this.animationFrame = null;
    this.inputTimer = null;
    this.renderer = new CompassRenderer(canvas);
  }

  /** Attaches event listeners and renders the initial compass state. */
  initialize() {
    this.headingInput.value = this.heading;
    this.addEventListeners();
    new ResizeObserver(() => this.draw()).observe(this.canvas);
    this.draw();
  }

  /** Registers the UI, pointer, and color-scheme listeners. */
  addEventListeners() {
    this.headingInput.addEventListener("input", () => this.queueHeadingUpdate());
    this.canvas.addEventListener("pointermove", (event) => this.showPointerBearing(event));
    this.canvas.addEventListener("pointerleave", () => this.clearPointerBearing());
    this.marker.addEventListener("pointerdown", (event) => this.startMarkerDrag(event));
    this.marker.addEventListener("pointermove", (event) => this.dragMarker(event));
    this.marker.addEventListener("pointerup", (event) => this.endMarkerDrag(event));
    this.marker.addEventListener("pointercancel", (event) => this.endMarkerDrag(event));
    this.northControl.addEventListener("click", () => this.rotateNorth());
  }

  /** Debounces typed headings so a partial number does not animate immediately. */
  queueHeadingUpdate() {
    clearTimeout(this.inputTimer);
    this.inputTimer = setTimeout(() => this.setHeadingFromInput(), INPUT_DEBOUNCE_MS);
  }

  /** Validates the heading field and starts its bearing animation. */
  setHeadingFromInput() {
    this.heading = normalizeBearing(Number(this.headingInput.value) || 0);
    this.headingInput.value = this.heading;
    this.animateHeading();
  }

  /** Converts a pointer location to a bearing in the unrotated compass coordinate system. */
  getEventBearing(event) {
    const bounds = this.canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    const screenBearing = Math.atan2(x, -y) * 180 / Math.PI;
    return normalizeBearing(screenBearing - this.northOffset);
  }

  /** Displays the canvas hover bearing and redraws the pointer guide. */
  showPointerBearing(event) {
    this.pointerBearing = this.getEventBearing(event);
    this.readout.textContent = `${String(this.pointerBearing).padStart(3, "0")}°`;
    this.draw();
  }

  /** Removes the canvas hover bearing and pointer guide. */
  clearPointerBearing() {
    this.pointerBearing = null;
    this.readout.textContent = "-";
    this.draw();
  }

  /** Begins dragging the runway marker and applies the initial pointer position. */
  startMarkerDrag(event) {
    this.marker.setPointerCapture(event.pointerId);
    this.setHeadingFromMarker(event);
  }

  /** Updates the runway heading while its marker owns the pointer. */
  dragMarker(event) {
    if (this.marker.hasPointerCapture(event.pointerId)) this.setHeadingFromMarker(event);
  }

  /** Releases the marker's pointer capture when its drag ends. */
  endMarkerDrag(event) {
    if (this.marker.hasPointerCapture(event.pointerId)) this.marker.releasePointerCapture(event.pointerId);
  }

  /** Synchronizes the heading field with a marker-drag bearing. */
  setHeadingFromMarker(event) {
    this.heading = this.getEventBearing(event);
    this.shownHeading = this.heading;
    this.headingInput.value = this.heading;
    this.animateHeading();
  }

  /** Rotates the display's north reference clockwise by one quarter turn. */
  rotateNorth() {
    this.northOffset = normalizeBearing(this.northOffset + 90);
    const offset = `${this.northOffset}deg`;
    this.canvas.style.setProperty("--north-offset", offset);
    this.northVane.style.setProperty("--north-offset", offset);
    this.draw();
  }

  /** Animates the rendered heading along its shortest rotational path. */
  animateHeading() {
    cancelAnimationFrame(this.animationFrame);
    const initialHeading = this.shownHeading;
    const turn = ((this.heading - initialHeading + 540) % 360) - 180;
    const startTime = performance.now();
    this.animationFrame = requestAnimationFrame((now) => this.renderAnimationFrame(now, startTime, initialHeading, turn));
  }

  /** Renders one eased heading-animation frame. */
  renderAnimationFrame(now, startTime, initialHeading, turn) {
    const progress = Math.min((now - startTime) / ANIMATION_DURATION_MS, 1);
    this.shownHeading = normalizeBearing(initialHeading + turn * (1 - (1 - progress) ** 3));
    this.draw();
    this.animationFrame = progress < 1
      ? requestAnimationFrame((time) => this.renderAnimationFrame(time, startTime, initialHeading, turn))
      : null;
  }

  /** Draws the canvas and places the marker for the current visual state. */
  draw() {
    this.renderer.draw(this.shownHeading, this.pointerBearing);
    this.positionMarker();
  }

  /** Positions and rotates the draggable marker at the current displayed heading. */
  positionMarker() {
    const bearing = normalizeBearing(this.shownHeading + this.northOffset);
    const angle = bearing * Math.PI / 180;
    this.marker.style.left = `${50 + Math.sin(angle) * 50}%`;
    this.marker.style.top = `${50 - Math.cos(angle) * 50}%`;
    this.marker.style.transform = `translate(-50%, -50%) rotate(${bearing}deg)`;
  }
}

/** Creates the controller after confirming every required page element is present. */
function createCompass() {
  const canvas = document.querySelector("#compass");
  const headingInput = document.querySelector("#heading");
  const marker = document.querySelector(".marker");
  const northControl = document.querySelector("#north-control");
  const northVane = document.querySelector(".north-vane");
  const readout = document.querySelector("#readout-value");
  if (!canvas || !headingInput || !marker || !northControl || !northVane || !readout) return null;

  return new RunwayCompass({ canvas, headingInput, marker, northControl, northVane, readout });
}

const compass = createCompass();
compass?.initialize();
