import { Description, Field, Label, Switch } from '@headlessui/react';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { ErrorMessage } from '../ui/ErrorMessage';

/** Turns push notifications of this browser on and off. */
export const PushSettings = () => {
  const { isSupported, isSubscribed, isPending, subscribe, unsubscribe } = usePushNotifications();
  const isDenied = isSupported && window.Notification.permission === 'denied';

  let description = 'Get new messages and requests even when the site is closed.';
  if (!isSupported) {
    description =
      "This browser doesn't support push notifications. On iPhone and iPad, add the site to the Home Screen first.";
  } else if (isDenied) {
    description = 'Notifications are blocked. Allow them for this site in the browser settings.';
  }

  return (
    <div className="mb-6 px-4 py-3 bg-purple-50 border border-purple-100 rounded-2xl">
      <Field className="flex items-center justify-between gap-4">
        <div>
          <Label className="text-sm font-medium text-content-main">Push notifications</Label>
          <Description className="text-xs text-gray-600 mt-1">{description}</Description>
        </div>
        <Switch
          checked={isSubscribed}
          onChange={isEnabled => (isEnabled ? subscribe : unsubscribe).mutate()}
          disabled={!isSupported || isDenied || isPending}
          className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            isSubscribed ? 'bg-purple-main' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
              isSubscribed ? 'translate-x-5' : ''
            }`}
          />
        </Switch>
      </Field>
      {!isDenied && <ErrorMessage error={subscribe.error ?? unsubscribe.error} className="mt-3" />}
    </div>
  );
};
