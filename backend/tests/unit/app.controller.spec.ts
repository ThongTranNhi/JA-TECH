import { AppController } from '../../src/app.controller';

describe('AppController', () => {
  it('returns ok health status', () => {
    const result = new AppController().getHealth();
    expect(result.status).toBe('ok');
    expect(typeof result.timestamp).toBe('string');
  });
});
