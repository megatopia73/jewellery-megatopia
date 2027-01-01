import { defaults } from "../catalog";
export const initial = () => ({
  hero: 0,
  crystal: 0,
  selected: 0,
  items: [0, 1, 2, 3, 4, 5, 6, 7],
  config: defaults(0),
  loupe: false,
  lab: false,
  blocked: false,
  catalogue: false,
  studio: 0,
  brightness: 1,
  spin: false,
  zoom: 1,
  reset: 0,
  slide: 0,
  expand: false,
  part: -1,
  skip: false,
  gyroX: 0,
  gyroY: 0,
});
export type View = ReturnType<typeof initial>;
export type Actions = {
  ready: () => void;
  select: (n: number) => void;
  inspect: (n: number) => void;
  magnify: (k: number) => void;
  chapter: (n: number) => void;
  slide: (d: number) => void;
  fail: () => void;
  part: (n: number) => void;
};
