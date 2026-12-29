// THE PACE. Watches how long frames take. When this computer cannot keep up, the city is drawn in fewer dots until it can;
// when there is room again, it goes back. One step at a time and seconds apart, so nobody sees it happen.
const STEPS = [1, .85, .72, .6], SLOW = 1 / 48, SPAN = 1.6; // shares of the width; a frame that takes longer than SLOW is too long; seconds it looks at before it judges

export class Pace {
  constructor(post) { this.post = post; this.i = 0; this.sum = 0; this.n = 0; this.bad = 0; this.first = 0; this.wait = 12; this.calm = 0; this.rest = 0; this.off = 45; this.up = false; }
  /** real: seconds since the last frame. */
  step(real) {
    if (real > 1) { this.sum = this.n = this.bad = 0; return; } // the page was hidden
    this.sum += real; this.n++; if (real > SLOW) this.bad++; if (this.sum < SPAN) return; const mean = this.sum / this.n, slow = this.bad > this.n * .6, span = this.sum; this.sum = this.n = this.bad = 0; if (this.rest > 0) this.rest -= span; // one long frame now and then is something else
    if (this.up) { this.up = false; if (slow) { this.go(this.i + 1); this.wait = Math.min(300, this.wait * 2.5); return; } } // back up was too early
    if (!slow) { this.first = 0; this.calm += span; if (this.i && this.calm > this.wait) { this.calm = 0; this.up = true; this.go(this.i - 1); } return; }
    this.calm = 0; if (this.rest > 0) return; if (!this.first) this.first = mean;
    if (this.i < STEPS.length - 1) this.go(this.i + 1);
    else if (mean > this.first * .9) { this.go(0); this.first = 0; this.rest = this.off; this.off = Math.min(900, this.off * 3); } // fewer dots did not help: it is not the drawing that takes the time, so keep the sharp picture
  }
  go(i) { this.i = Math.max(0, Math.min(STEPS.length - 1, i)); this.post.ease(STEPS[this.i]); }
}
