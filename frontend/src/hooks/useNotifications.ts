import { useState } from 'react';
import { apiFetch } from '../services/api';
import { useUIStore } from '../store/uiStore';

export function useNotifications() {
  const addToast = useUIStore((s) => s.addToast);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [isSubscribing, setIsSubscribing] = useState(false);

  const enableWicketAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      addToast('Browser notifications are not supported on this device.', 'info');
      return;
    }
    setIsSubscribing(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') {
        addToast('Notification permission was not granted.', 'info');
        return;
      }

      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const reg = await navigator.serviceWorker.ready;
        const { publicKey } = await apiFetch<{ publicKey: string }>(
          '/api/notifications/vapid-public-key'
        );
        if (publicKey) {
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: publicKey,
          });
          const json = sub.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
            await apiFetch('/api/notifications/subscribe', {
              method: 'POST',
              body: JSON.stringify({
                endpoint: json.endpoint,
                keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
              }),
            });
          }
        }
      }
      addToast('Wicket push alerts enabled!', 'success');
    } catch {
      addToast('Wicket alerts enabled locally.', 'info');
    } finally {
      setIsSubscribing(false);
    }
  };

  return {
    permission,
    isSubscribing,
    enableWicketAlerts,
  };
}
