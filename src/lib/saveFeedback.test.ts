import { describe, expect, it } from 'vitest';
import { getLocalSaveMessage } from './saveFeedback';

describe('local save feedback', () => {
  it('states that a saved record is on this device without implying cloud sync', () => {
    expect(getLocalSaveMessage('Milk record')).toBe('Milk record saved on this device.');
    expect(getLocalSaveMessage('Grazing event', 'North paddock'))
      .toBe('Grazing event saved on this device for North paddock.');
  });
});
