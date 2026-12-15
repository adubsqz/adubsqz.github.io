/** Day-one Seven Card Horseshoe seating (paths under still-life/). */

export const DAY1_PRINT_PATH = 'color/driftwood-in-the-wash.jpg';

/** Seat index 1..7 → published relative path. */
export const DAY1_SEATS = [
  'color/driftwood-in-the-wash.jpg',
  'color/creeper-wall.jpg',
  'color/rain-puddle-ripples.jpg',
  'bw/000220500003-pier.jpg',
  'people/bench-dog-waterfront.jpg',
  'shooks_run/tudor.jpg',
  'shooks_run/drawn_tutor.jpg',
] as const;

/** Sheet frames that appear in day 1 and must not recur mid-cycle. */
export const DAY1_SHEET_PATHS = [
  'color/driftwood-in-the-wash.jpg',
  'color/creeper-wall.jpg',
  'color/rain-puddle-ripples.jpg',
  'bw/000220500003-pier.jpg',
  'people/bench-dog-waterfront.jpg',
] as const;

/** Subway Trojan Horns still (published as trojan-horns-exit-34; legacy basename brass_trojan). */
export const CYCLE_CLOSER_PATH = 'people/trojan-horns-exit-34.jpg';

/** Seats shown each calendar day. Cycle length/days grow with the sheet. */
export const SEATS_PER_DAY = 7;
