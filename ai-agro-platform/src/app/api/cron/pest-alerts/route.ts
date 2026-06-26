import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import webpush from 'web-push';

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:info@satyamagrotech.in',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string,
  process.env.VAPID_PRIVATE_KEY as string
);

export async function GET(req: Request) {
  try {
    // In a real scenario, this would check an authorization header to ensure only Vercel Cron or authorized runner can call it.
    // For demo purposes, we will allow it but in production:
    // const authHeader = req.headers.get('authorization');
    // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const subscriptions = await prisma.pushSubscription.findMany();

    if (subscriptions.length === 0) {
      return NextResponse.json({ message: 'No active subscriptions' });
    }

    // Mock open-meteo logic finding high pest risk
    const mockPestAlert = {
      title: "⚠️ High Pest Risk Alert",
      body: "High aphid risk for your wheat tomorrow due to high humidity. Apply Chlorpyrifos."
    };

    let successCount = 0;
    let failCount = 0;

    for (const sub of subscriptions) {
      // Only send if the user has notifications enabled
      const user = await prisma.user.findUnique({ where: { id: sub.userId } });
      if (!user?.notificationsEnabled) continue;

      const pushConfig = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        }
      };

      try {
        await webpush.sendNotification(pushConfig, JSON.stringify(mockPestAlert));
        successCount++;
      } catch (err: any) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          // Subscription expired or unsubscribed, remove from DB
          await prisma.pushSubscription.delete({ where: { id: sub.id } });
        }
        failCount++;
      }
    }

    return NextResponse.json({ success: true, sent: successCount, failed: failCount });
  } catch (error: any) {
    console.error('Pest Alert Cron API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
