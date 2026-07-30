/** Draws the Runway Bearing Compass canvas and exposes its bearing helpers. */

const DEGREES_PER_CIRCLE = 360;
const DEGREES_PER_RUNWAY_NUMBER = 10;
const MAX_PIXEL_RATIO = 2;

/** Normalizes an angle to a whole-number compass bearing. */
export function normalizeBearing(value) {
  return ((Math.round(value) % DEGREES_PER_CIRCLE) + DEGREES_PER_CIRCLE) % DEGREES_PER_CIRCLE;
}

/** Formats a compass bearing as a three-digit label. */
function formatBearing(value) {
  return String(normalizeBearing(value)).padStart(3, "0");
}

/** Returns the runway designation for a compass bearing. */
function formatRunwayNumber(value) {
  const bearing = normalizeBearing(value) || DEGREES_PER_CIRCLE;
  return Math.round(bearing / DEGREES_PER_RUNWAY_NUMBER).toString().padStart(2, "0");
}

/** Returns a color palette that matches the active system color scheme. */
function getPalette(isDark) {
  return isDark
    ? ["#9bb2bc", "#617780", "#e6eff1", "#91a8b0", "#18262c", "#f4a75e", "#83d594"]
    : ["#6f8793", "#98aab3", "#233842", "#2e4651", "#f7faf9", "#e68742", "#31854a"];
}

/** Owns the canvas drawing context and renders compass state supplied by the controller. */
export class CompassRenderer {
  /** Creates a renderer for the supplied compass canvas. */
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.colorScheme = matchMedia("(prefers-color-scheme: dark)");
    this.colorScheme.addEventListener("change", () => this.draw(this.shownHeading, this.pointerBearing));
  }

  /** Draws a heading, with an optional compass-bearing pointer guide. */
  draw(shownHeading, pointerBearing) {
    this.shownHeading = shownHeading;
    this.pointerBearing = pointerBearing;
    const size = Math.min(this.canvas.clientWidth, this.canvas.clientHeight);
    if (!size) return;

    this.resizeCanvas(size);
    const geometry = this.getGeometry(size);
    this.drawCompass(geometry, getPalette(this.colorScheme.matches));
  }

  /** Resizes the backing store for sharp drawing on high-density displays. */
  resizeCanvas(size) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.canvas.width = size * pixelRatio;
    this.canvas.height = size * pixelRatio;
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.context.clearRect(0, 0, size, size);
  }

  /** Returns layout measurements derived from the canvas size. */
  getGeometry(size) {
    return { size, center: size / 2, outerRadius: size * 0.375, innerRadius: size * 0.235 };
  }

  /** Draws the compass components in visual stacking order. */
  drawCompass(geometry, palette) {
    this.context.textAlign = "center";
    this.context.textBaseline = "middle";
    this.drawTickMarks(geometry, palette);
    this.drawBearingLabels(geometry, palette);
    this.drawReferenceLabels(geometry, palette);
    this.drawRunway(geometry, palette);
    this.drawPointerGuide(geometry, palette);
  }

  /** Draws five-degree compass ticks with emphasized 15- and 45-degree intervals. */
  drawTickMarks({ center, outerRadius, size }, palette) {
    for (let bearing = 0; bearing < DEGREES_PER_CIRCLE; bearing += 5) {
      const angle = bearing * Math.PI / 180;
      const major = bearing % 45 === 0;
      const medium = bearing % 15 === 0;
      const innerRadius = outerRadius - (major ? size * 0.06 : medium ? size * 0.04 : size * 0.026);
      this.context.strokeStyle = major ? palette[0] : palette[1];
      this.context.lineWidth = major ? 2.8 : medium ? 2 : 1.45;
      this.drawLine(center, center, angle, innerRadius, outerRadius);
    }
  }

  /** Draws the eight primary bearing labels around the compass. */
  drawBearingLabels({ center, outerRadius, size }, palette) {
    this.context.fillStyle = palette[2];
    this.context.font = `500 ${Math.max(15, size * 0.048)}px ui-monospace, monospace`;
    for (let offset = 0; offset < DEGREES_PER_CIRCLE; offset += 45) {
      this.drawRotatedText(formatBearing(this.shownHeading + offset), this.shownHeading + offset, outerRadius + size * 0.075, center);
    }
  }

  /** Draws the two green reference labels near the runway. */
  drawReferenceLabels({ center, outerRadius, size }, palette) {
    this.context.fillStyle = palette[6];
    this.context.font = `700 ${Math.max(13, size * 0.037)}px ui-monospace, monospace`;
    for (const offset of [-30, 30]) {
      this.drawRotatedText(formatBearing(this.shownHeading + offset), this.shownHeading + offset, outerRadius - size * 0.105, center);
    }
  }

  /** Draws the runway body, centerline, and reciprocal runway designations. */
  drawRunway({ center, innerRadius, size }, palette) {
    const length = innerRadius * 1.75;
    const width = Math.max(20, size * 0.062);
    this.context.save();
    this.context.translate(center, center);
    this.context.rotate(this.shownHeading * Math.PI / 180);
    this.context.fillStyle = palette[3];
    this.context.fillRect(-width / 2, -length / 2, width, length);
    this.drawRunwayCenterline(length, size, palette);
    this.drawRunwayDesignations(length, size, palette);
    this.context.restore();
  }

  /** Draws the dashed centerline over the runway body. */
  drawRunwayCenterline(length, size, palette) {
    this.context.strokeStyle = palette[4];
    this.context.lineWidth = Math.max(2, size * 0.008);
    this.context.setLineDash([size * 0.035, size * 0.022]);
    this.context.beginPath();
    this.context.moveTo(0, -length / 2 + size * 0.025);
    this.context.lineTo(0, length / 2 - size * 0.025);
    this.context.stroke();
    this.context.setLineDash([]);
  }

  /** Draws readable runway designations at each end of the runway. */
  drawRunwayDesignations(length, size, palette) {
    this.context.fillStyle = palette[2];
    this.context.font = `700 ${Math.max(16, size * 0.056)}px ui-monospace, monospace`;
    this.context.fillText(formatRunwayNumber(this.shownHeading), 0, length / 2 + size * 0.055);
    this.context.save();
    this.context.translate(0, -length / 2 - size * 0.055);
    this.context.rotate(Math.PI);
    this.context.fillText(formatRunwayNumber(this.shownHeading + 180), 0, 0);
    this.context.restore();
  }

  /** Draws the hover guide from the compass center to the pointed bearing. */
  drawPointerGuide({ center, outerRadius, size }, palette) {
    if (this.pointerBearing === null) return;

    const radius = outerRadius - size * 0.048;
    const angle = this.pointerBearing * Math.PI / 180;
    this.context.strokeStyle = palette[5];
    this.context.lineWidth = 2;
    this.context.setLineDash([6, 5]);
    this.drawLine(center, center, angle, 0, radius);
    this.context.setLineDash([]);
    this.context.fillStyle = palette[5];
    this.context.beginPath();
    this.context.arc(center + Math.sin(angle) * radius, center - Math.cos(angle) * radius, 4.5, 0, Math.PI * 2);
    this.context.fill();
  }

  /** Draws one radial line between two distances from a shared center point. */
  drawLine(centerX, centerY, angle, startRadius, endRadius) {
    this.context.beginPath();
    this.context.moveTo(centerX + Math.sin(angle) * startRadius, centerY - Math.cos(angle) * startRadius);
    this.context.lineTo(centerX + Math.sin(angle) * endRadius, centerY - Math.cos(angle) * endRadius);
    this.context.stroke();
  }

  /** Draws a label aligned to its radial compass bearing. */
  drawRotatedText(text, bearing, radius, center) {
    const angle = normalizeBearing(bearing) * Math.PI / 180;
    this.context.save();
    this.context.translate(center + Math.sin(angle) * radius, center - Math.cos(angle) * radius);
    this.context.rotate(angle);
    this.context.fillText(text, 0, 0);
    this.context.restore();
  }
}
