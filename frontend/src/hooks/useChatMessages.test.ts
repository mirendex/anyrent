import { expect, it } from 'vitest';
import type { Message } from '../types';
import { mergeMessages } from './useChatMessages';

const makeMessages = (...ids: number[]) => ids.map(id => ({ id }) as Message);

it('messages that came while the list was loading are not lost', () => {
  expect(mergeMessages(makeMessages(2, 1), makeMessages(4, 3, 2, 1))).toEqual(makeMessages(4, 3, 2, 1));
  expect(mergeMessages(makeMessages(3, 2, 1), makeMessages(3))).toEqual(makeMessages(3, 2, 1));
  expect(mergeMessages([], makeMessages(1))).toEqual(makeMessages(1));
  expect(mergeMessages(makeMessages(1))).toEqual(makeMessages(1));
});
