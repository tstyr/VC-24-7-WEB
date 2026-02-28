import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase, VoiceLog } from '@/lib/database';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = parseInt(searchParams.get('skip') || '0');
    const userId = searchParams.get('userId');
    const action = searchParams.get('action');

    // フィルター構築
    const filter: any = {};
    if (userId) filter.userId = userId;
    if (action) filter.action = action;

    // ログ取得
    const logs = await VoiceLog
      .find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip)
      .lean();

    const total = await VoiceLog.countDocuments(filter);

    return NextResponse.json({
      success: true,
      data: logs,
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + limit < total
      }
    });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// Botから直接ログを送信する場合のPOSTエンドポイント
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { userId, username, guildId, channelId, channelName, action } = body;

    // バリデーション
    if (!userId || !username || !guildId || !channelId || !channelName || !action) {
      return NextResponse.json(
        { success: false, error: '必須フィールドが不足しています' },
        { status: 400 }
      );
    }

    if (!['join', 'leave'].includes(action)) {
      return NextResponse.json(
        { success: false, error: 'actionはjoinまたはleaveである必要があります' },
        { status: 400 }
      );
    }

    // ログ作成
    const log = await VoiceLog.create({
      userId,
      username,
      guildId,
      channelId,
      channelName,
      action,
      timestamp: new Date()
    });

    return NextResponse.json({
      success: true,
      data: log
    });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
