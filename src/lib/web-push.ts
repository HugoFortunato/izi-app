import webpush from "web-push";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

function vapidDetails() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:contato@iziapp.co";

  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys missing");
  }

  return { publicKey, privateKey, subject };
}

export function configureWebPush() {
  const { publicKey, privateKey, subject } = vapidDetails();

  webpush.setVapidDetails(subject, publicKey, privateKey);
}

export async function sendPushNotification(
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  },
  payload: PushPayload
) {
  configureWebPush();

  await webpush.sendNotification(subscription, JSON.stringify(payload));
}
