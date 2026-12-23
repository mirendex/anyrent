/** pluralize(3, 'review') === 'reviews' */
export const pluralize = (count: number, noun: string) => (count === 1 ? noun : `${noun}s`);

/** formatCount(3, 'review') === '3 reviews' */
export const formatCount = (count: number, noun: string) =>
  `${count.toLocaleString('en-US')} ${pluralize(count, noun)}`;
