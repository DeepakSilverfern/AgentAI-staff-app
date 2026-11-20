import { pushSupport, subscribeToPush, unsubscribeFromPush, urlBase64ToUint8Array } from './push';

const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

function fakeSubscription(endpoint: string, key: Uint8Array) {
  return {
    endpoint,
    options: { applicationServerKey: key.buffer },
    toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }),
    unsubscribe: vi.fn(async () => true),
  };
}

function setUserAgent(ua: string, touch = 0) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
  Object.defineProperty(navigator, 'maxTouchPoints', { value: touch, configurable: true });
}

afterEach(() => {
  window.localStorage.clear();
  setUserAgent('Mozilla/5.0 (X11; Linux x86_64) Chrome/130');
});

describe('push', () => {
  it('decodes the VAPID key', () => {
    const bytes = urlBase64ToUint8Array(KEY);
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4); // uncompressed P-256 point
  });

  it('tells iPhone users in Safari that push needs the home screen app', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1', 5);
    expect(pushSupport()).toBe('ios-install');
  });

  describe('with a service worker', () => {
    let current: ReturnType<typeof fakeSubscription> | null;
    const pushManager = {
      getSubscription: vi.fn(async () => current),
      subscribe: vi.fn(async ({ applicationServerKey }: { applicationServerKey: Uint8Array }) => (current = fakeSubscription('https://push.example/new', applicationServerKey))),
    };
    beforeEach(() => {
      current = null;
      Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve({ pushManager }), getRegistration: async () => ({ pushManager }) }, configurable: true });
    });

    it('subscribes and stores the subscription with the backend once per device and user', async () => {
      const send = vi.fn(async () => new Response(null, { status: 201 }));
      await subscribeToPush('ravi', KEY, send as typeof fetch);
      await subscribeToPush('ravi', KEY, send as typeof fetch);
      expect(pushManager.subscribe).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith('/api/v1/me/push-subscriptions', expect.objectContaining({ method: 'POST' }));
      expect(JSON.parse((send.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toMatchObject({ endpoint: 'https://push.example/new', keys: { p256dh: 'p', auth: 'a' } });

      await subscribeToPush('hassan', KEY, send as typeof fetch);
      expect(send).toHaveBeenCalledTimes(2);
    });

    it('replaces a subscription made with an old key', async () => {
      const old = fakeSubscription('https://push.example/old', new Uint8Array([1, 2, 3]));
      current = old;
      await subscribeToPush('ravi', KEY, vi.fn(async () => new Response(null, { status: 201 })) as typeof fetch);
      expect(old.unsubscribe).toHaveBeenCalled();
      expect(current?.endpoint).toBe('https://push.example/new');
    });

    it('forgets the device with the backend and the browser on sign-out', async () => {
      const sub = fakeSubscription('https://push.example/x', urlBase64ToUint8Array(KEY));
      current = sub;
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
      await unsubscribeFromPush();
      expect(fetchSpy).toHaveBeenCalledWith('/api/v1/me/push-subscriptions', expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ endpoint: 'https://push.example/x' }) }));
      expect(sub.unsubscribe).toHaveBeenCalled();
      fetchSpy.mockRestore();
    });
  });
});
