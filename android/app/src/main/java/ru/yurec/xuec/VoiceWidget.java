package ru.yurec.xuec;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

/** Виджет «Голос двора»: кнопка play запускает случайную реплику. */
public class VoiceWidget extends AppWidgetProvider {
    public static final String ACTION_PLAY = "ru.yurec.xuec.VOICE_PLAY";
    public static final String PREFS = "yurec_voice";
    public static final String KEY_LINE = "line";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int i = 0; i < ids.length; i++) bind(ctx, mgr, ids[i]);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (intent == null || !ACTION_PLAY.equals(intent.getAction())) return;
        try {
            Intent svc = new Intent(ctx, VoiceService.class);
            svc.setAction(VoiceService.ACTION_PLAY);
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(svc);
            else ctx.startService(svc);
        } catch (Exception ignored) {
        }
    }

    public static String pin(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return "old";
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            if (mgr == null || !mgr.isRequestPinAppWidgetSupported()) return "need";
            ComponentName cn = new ComponentName(ctx, VoiceWidget.class);
            boolean ok = mgr.requestPinAppWidget(cn, null, null);
            return ok ? "ok" : "need";
        } catch (Exception e) {
            return "need";
        }
    }

    public static void showLine(Context ctx, String line) {
        prefs(ctx).edit().putString(KEY_LINE, line == null ? "" : line).apply();
        refresh(ctx);
    }

    public static void refresh(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, VoiceWidget.class));
        if (ids == null) return;
        for (int i = 0; i < ids.length; i++) bind(ctx, mgr, ids[i]);
    }

    private static void bind(Context ctx, AppWidgetManager mgr, int id) {
        String line = prefs(ctx).getString(KEY_LINE, "");
        if (line == null || line.length() == 0) line = "Случайный голос героя";
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_voice);
        rv.setTextViewText(R.id.voice_line, line);
        Intent play = new Intent(ctx, VoiceWidget.class);
        play.setAction(ACTION_PLAY);
        int flags = android.app.PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= android.app.PendingIntent.FLAG_IMMUTABLE;
        rv.setOnClickPendingIntent(R.id.voice_play, android.app.PendingIntent.getBroadcast(ctx, 91, play, flags));
        mgr.updateAppWidget(id, rv);
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
