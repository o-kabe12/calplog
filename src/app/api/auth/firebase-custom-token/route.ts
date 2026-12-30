import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../lib/authOptions";

// Firebase Admin SDK の初期化に必要なモジュール
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// ビルド時や未認証のリクエストでは秘密鍵を読み込まない。
function getAdminAuth() {
  const app = getApps()[0];
  if (app) return getAuth(app);

  const projectId = process.env.FIREBASE_ADMIN_SDK_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_SDK_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_SDK_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Firebase Admin SDK の環境変数が設定されていません。");
  }

  return getAuth(
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    }),
  );
}

export async function GET() {
  try {
    // NextAuth.js のサーバーサイドセッションを取得
    const session = await getServerSession(authOptions);

    // セッションがない、またはユーザーのメールアドレスがない場合は認証エラーを返す
    if (!session || !session.user?.email) {
      console.warn(
        "カスタムトークン生成リクエスト: ユーザーが認証されていません、またはメールアドレスがありません。",
      );
      return NextResponse.json(
        { error: "Unauthorized: User not authenticated or email missing." },
        { status: 401 },
      );
    }

    // Firebase Admin SDK を使ってカスタムトークンを生成
    const customToken = await getAdminAuth().createCustomToken(session.user.email, {
      email: session.user.email,
      email_verified: true,
    });

    // 生成したカスタムトークンをクライアントに返す
    return NextResponse.json({ token: customToken });
  } catch (error) {
    console.error("カスタムトークン生成中にエラーが発生しました:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
