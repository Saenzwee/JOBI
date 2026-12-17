import { ConfirmationAction, ConfirmationPrompt } from './confirmation-action';

describe('ConfirmationAction', () => {
  const prompt: ConfirmationPrompt = {
    title: '¿Publicar oferta?',
    message: 'Confirma la publicación.',
    confirmLabel: 'Publicar'
  };

  it('should wait for explicit confirmation and execute only once', () => {
    const action = new ConfirmationAction();
    const callback = vi.fn();
    action.request(prompt, callback);
    expect(action.prompt()).toEqual(prompt);
    expect(callback).not.toHaveBeenCalled();
    action.confirm();
    expect(action.prompt()).toBeNull();
    expect(callback).toHaveBeenCalledTimes(1);
    action.confirm();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should discard the action and invoke cancellation only once', () => {
    const action = new ConfirmationAction();
    const callback = vi.fn();
    const cancelled = vi.fn();
    action.request(prompt, callback, cancelled);
    action.cancel();
    action.cancel();
    action.confirm();
    expect(callback).not.toHaveBeenCalled();
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(action.prompt()).toBeNull();
  });

  it('should not replace a pending operation', () => {
    const action = new ConfirmationAction();
    const first = vi.fn();
    const second = vi.fn();
    action.request(prompt, first);
    action.request({ ...prompt, title: 'Otra operación' }, second);
    expect(action.prompt()).toEqual(prompt);
    action.confirm();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('should permit a new request after cancellation', () => {
    const action = new ConfirmationAction();
    const first = vi.fn();
    const second = vi.fn();
    action.request(prompt, first);
    action.cancel();
    action.request(prompt, second);
    action.confirm();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
