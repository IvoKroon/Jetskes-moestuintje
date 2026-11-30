// Vercel-functie: /api/highscores
//   GET  -> { top: [{ naam, score, datum }] }   (?aantal=N voor meer dan de top 10, max 100)
//   POST { naam, score, tijd } -> { top, plek }
import { behandel, blobOpslag } from './_highscore.js';

export function GET(request) {
  return behandel(request, blobOpslag());
}

export function POST(request) {
  return behandel(request, blobOpslag());
}
