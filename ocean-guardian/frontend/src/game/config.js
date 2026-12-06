// Game data: characters, food, trash and ocean facts (same values as the Pygame version).
import {
  drawTurtle, drawShark, drawReefShark, drawClownfish, drawDiver,
  drawFoodFish, drawFoodShrimp, drawFoodKelp, drawFoodStar,
  drawTrashBottle, drawTrashBag, drawTrashCan, drawTrashNet,
} from './draw.js';

// WIDTH follows the screen's shape (height is always 750 game units), so the ocean fills the whole display.
export let WIDTH = 500;
export const setWidth = (w) => { WIDTH = Math.max(500, Math.round(w)); };
export const HEIGHT = 750;
export const MAX_HITS = 3;
export const SECONDS_PER_LEVEL = 8;

export const CHARACTERS = {
  turtle: { name: 'Sea Turtle', trait: 'Balanced', speed: 5.78, size: 66, draw: drawTurtle },
  shark: { name: 'Shark', trait: 'Fast', speed: 7.7, size: 70, draw: drawShark },
  reef_shark: { name: 'Reef Shark', trait: 'Bold', speed: 6.85, size: 68, draw: drawReefShark },
  clownfish: { name: 'Clownfish', trait: 'Agile', speed: 7.28, size: 46, draw: drawClownfish },
  diver: { name: 'Diver', trait: 'Steady', speed: 6.21, size: 58, draw: drawDiver },
};

export const CHAR_ORDER = ['turtle', 'shark', 'reef_shark', 'clownfish', 'diver'];

// Rotation (pygame degrees, counter-clockwise) that turns each artwork to face UP.
export const BASE_TO_UP = { turtle: -90, shark: 90, reef_shark: 90, clownfish: 90, diver: 0 };

export const FOOD_TYPES = [
  { name: 'Fish', points: 10, draw: drawFoodFish },
  { name: 'Shrimp', points: 15, draw: drawFoodShrimp },
  { name: 'Kelp', points: 8, draw: drawFoodKelp },
  { name: 'Starfish', points: 25, draw: drawFoodStar },
];

export const TRASH_TYPES = [
  { name: 'Bottle', draw: drawTrashBottle },
  { name: 'Bag', draw: drawTrashBag },
  { name: 'Can', draw: drawTrashCan },
  { name: 'Rings', draw: drawTrashNet },
];

export const FACTS = [
  'Over 8 million tons of plastic enter our oceans every year.',
  'Sea turtles often mistake plastic bags for jellyfish, their favorite food.',
  'Plastic can take up to 500 years to decompose in the ocean.',
  'Microplastics have been found in over 100 marine species.',
  'A single plastic bottle can persist in the ocean for 450 years.',
  "Fishing nets left in the sea ('ghost nets') trap and kill marine life.",
  'Marine plastic pollution affects at least 700 marine species worldwide.',
  'Cutting single-use plastics is one of the easiest ways to help marine life.',
];

export const levelOf = (t) => Math.min(99, 1 + Math.floor(t / SECONDS_PER_LEVEL));
