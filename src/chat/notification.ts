const NOTIFICATION_TITLE = 'KI für Kinder';
const NOTIFICATION_BODY = 'Die Antwort ist fertig!';
const NOTIFICATION_TAG = 'assistant-done';

const isSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

export const requestNotificationPermission = async (): Promise<void> => {
  if (!isSupported()) {
    console.warn('[notification] Browser unterstützt keine Notifications.');
    return;
  }
  if (Notification.permission === 'default') {
    try {
      const result = await Notification.requestPermission();
      if (result !== 'granted') {
        console.warn('[notification] Permission nicht erteilt:', result);
      }
    } catch (err) {
      console.warn('[notification] requestPermission fehlgeschlagen:', err);
    }
  } else if (Notification.permission === 'denied') {
    console.warn(
      '[notification] Notifications sind blockiert. Erlaube sie in den Browser-Einstellungen für diese Seite.'
    );
  }
};

export const notifyAssistantDone = (): void => {
  if (!isSupported()) return;
  if (Notification.permission !== 'granted') {
    console.warn(
      '[notification] Keine Permission — aktueller Status:',
      isSupported() ? Notification.permission : 'unsupported'
    );
    return;
  }
  try {
    const notification = new Notification(NOTIFICATION_TITLE, {
      body: NOTIFICATION_BODY,
      icon: '/icon.svg',
      tag: NOTIFICATION_TAG,
      silent: false,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch (err) {
    console.warn('[notification] Konnte Notification nicht anzeigen:', err);
  }
};
