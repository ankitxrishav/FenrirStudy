import { NextRequest, NextResponse } from "next/server";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";

// Initialize Firebase Admin SDK exactly once, supporting environment variable (Vercel) and local file fallback
if (!getApps().length) {
  try {
    let serviceAccount;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      // For Vercel production deployment: Read credentials from environment variable
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      console.log("Firebase Admin initialized using process.env.FIREBASE_SERVICE_ACCOUNT");
    } else {
      // For local development: Read credentials from root JSON file
      const jsonPath = path.join(process.cwd(), "fenrirstudyx-firebase-adminsdk-fbsvc-c457901450.json");
      if (fs.existsSync(jsonPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
        console.log("Firebase Admin initialized using local credentials JSON file");
      } else {
        throw new Error("Missing both process.env.FIREBASE_SERVICE_ACCOUNT and local credentials file.");
      }
    }

    initializeApp({
      credential: cert(serviceAccount),
    });
  } catch (error) {
    console.error("Firebase Admin initialization error:", error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const {
      roomId,
      messageId,
      senderId,
      senderName,
      text,
      mentionedUserIds = [],
      forcePing = false,
    } = await req.json();

    if (!roomId || !senderId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const db = getFirestore();
    const messaging = getMessaging();

    const roomRef = db.collection("rooms").doc(roomId);
    const roomSnap = await roomRef.get();

    if (!roomSnap.exists) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const roomData = roomSnap.data();
    const memberIds: string[] = roomData?.memberIds || [];
    const roomName = roomData?.name || "Study Room";

    const recipientIds = memberIds.filter(id => id !== senderId);

    if (recipientIds.length === 0) {
      return NextResponse.json({ message: "No other recipients in this room." });
    }

    const mentionedSet = new Set<string>(
      Array.isArray(mentionedUserIds) ? mentionedUserIds : []
    );
    const isUrgentBroadcast = Boolean(forcePing) || mentionedSet.size > 0;

    const normalTokens: string[] = [];
    const pingTokens: string[] = [];
    const userDocs = await Promise.all(
      recipientIds.map(id => db.collection("users").doc(id).get())
    );

    userDocs.forEach((snap: any) => {
      if (snap.exists) {
        const userData = snap.data();
        const userTokens: string[] = userData?.fcmTokens || [];
        const isTargetPing = Boolean(forcePing) && mentionedSet.size === 0
          ? true
          : mentionedSet.has(snap.id);
        userTokens.forEach(tok => {
          if (!tok) return;
          if (isTargetPing) {
            if (!pingTokens.includes(tok)) pingTokens.push(tok);
          } else if (!normalTokens.includes(tok)) {
            normalTokens.push(tok);
          }
        });
      }
    });

    if (normalTokens.length === 0 && pingTokens.length === 0) {
      return NextResponse.json({ message: "No active notification tokens found for recipients." });
    }

    const sendBatch = async (batchTokens: string[], urgent: boolean) => {
      if (batchTokens.length === 0) return { successCount: 0, responses: [] as any[] };
      const title = urgent
        ? `Ping · ${senderName} in #${roomName}`
        : `${senderName} in #${roomName}`;
      return messaging.sendEachForMulticast({
        notification: {
          title,
          body: text,
        },
        data: {
          roomId,
          messageId: messageId ? String(messageId) : "",
          title,
          body: String(text || ""),
          forcePing: urgent ? "true" : "false",
          mentionedUserIds: JSON.stringify(Array.from(mentionedSet)),
        },
        android: {
          priority: "high",
          notification: {
            channelId: urgent ? "fenrir_room_pings" : "fenrir_room_messages",
            defaultSound: true,
            defaultVibrateTimings: true,
          },
        },
        webpush: {
          headers: urgent ? { Urgency: "high" } : undefined,
          notification: {
            icon: "/icon/icon-192.png",
            badge: "/icon/icon-192.png",
            requireInteraction: urgent,
            click_action: `${req.nextUrl.origin}/rooms/${roomId}`,
          },
        },
        tokens: batchTokens,
      });
    };

    const [pingRes, normalRes] = await Promise.all([
      sendBatch(pingTokens, true),
      sendBatch(normalTokens, isUrgentBroadcast && mentionedSet.size === 0),
    ]);

    const tokens = [...pingTokens, ...normalTokens];
    const allResponses = [...(pingRes.responses || []), ...(normalRes.responses || [])];
    const successCount = (pingRes.successCount || 0) + (normalRes.successCount || 0);
    const response = { successCount, responses: allResponses };

    // Clean up dead/unregistered tokens in the background
    const deadTokensByUser: Record<string, string[]> = {};
    
    response.responses.forEach((resp: any, idx: number) => {
      if (!resp.success && resp.error?.code === "messaging/registration-token-not-registered") {
        const deadToken = tokens[idx];
        userDocs.forEach((snap: any) => {
          if (snap.exists) {
            const userId = snap.id;
            const userData = snap.data();
            const userTokens: string[] = userData?.fcmTokens || [];
            if (userTokens.includes(deadToken)) {
              if (!deadTokensByUser[userId]) {
                deadTokensByUser[userId] = [];
              }
              deadTokensByUser[userId].push(deadToken);
            }
          }
        });
      }
    });

    // Remove dead tokens from users in Firestore
    if (Object.keys(deadTokensByUser).length > 0) {
      const batch = db.batch();
      Object.entries(deadTokensByUser).forEach(([userId, deadToks]) => {
        const userRef = db.collection("users").doc(userId);
        batch.update(userRef, {
          fcmTokens: FieldValue.arrayRemove(...deadToks),
        });
      });
      await batch.commit();
      console.log(`Cleaned up ${Object.values(deadTokensByUser).flat().length} stale FCM tokens.`);
    }

    return NextResponse.json({
      success: true,
      sentCount: response.successCount,
    });
  } catch (error: any) {
    console.error("FCM room broadcast error:", error);
    return NextResponse.json({ error: error.message || "Failed to broadcast notifications" }, { status: 500 });
  }
}
