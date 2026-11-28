package ru.yurec.xuec;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class HeroWidget extends AppWidgetProvider {
    public static final String ACTION_TICK = "ru.yurec.xuec.HERO_TICK";
    public static final String PREFS = "yurec_hero_widget";
    public static final String KEY_HOURS = "hours";
    public static final String KEY_ID = "id";
    public static final String KEY_NAME = "name";
    public static final String KEY_ROLE = "role";
    public static final String KEY_PHOTO = "photo";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int i = 0; i < ids.length; i++) bind(ctx, mgr, ids[i], false);
        schedule(ctx);
    }

    @Override
    public void onEnabled(Context ctx) {
        pick(ctx, false);
        refreshAll(ctx, false);
        schedule(ctx);
    }

    @Override
    public void onDisabled(Context ctx) {
        cancel(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (intent == null) return;
        String act = intent.getAction();
        if (ACTION_TICK.equals(act)) {
            pick(ctx, true);
            refreshAll(ctx, false);
            schedule(ctx);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(act)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(act)) {
            refreshAll(ctx, false);
            schedule(ctx);
        }
    }

    public static int hours(Context ctx) {
        int h = prefs(ctx).getInt(KEY_HOURS, 24);
        if (h != 1 && h != 6 && h != 12 && h != 24) h = 24;
        return h;
    }

    public static void setHours(Context ctx, int h) {
        if (h != 1 && h != 6 && h != 12) h = 24;
        prefs(ctx).edit().putInt(KEY_HOURS, h).apply();
        pick(ctx, true);
        refreshAll(ctx, false);
        schedule(ctx);
    }

    public static String pin(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return "old";
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            if (mgr == null || !mgr.isRequestPinAppWidgetSupported()) return "need";
            ComponentName cn = new ComponentName(ctx, HeroWidget.class);
            boolean ok = mgr.requestPinAppWidget(cn, null, null);
            return ok ? "ok" : "need";
        } catch (Exception e) {
            return "need";
        }
    }

    public static void refreshAll(Context ctx, boolean next) {
        if (next) pick(ctx, true);
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, HeroWidget.class));
        if (ids == null) return;
        for (int i = 0; i < ids.length; i++) bind(ctx, mgr, ids[i], false);
    }

    private static void bind(Context ctx, AppWidgetManager mgr, int id, boolean next) {
        if (next) pick(ctx, true);
        SharedPreferences p = prefs(ctx);
        String name = p.getString(KEY_NAME, "");
        String role = p.getString(KEY_ROLE, "");
        String photo = p.getString(KEY_PHOTO, "");
        String cid = p.getString(KEY_ID, "yurec");
        if (name == null || name.length() == 0) {
            pick(ctx, false);
            name = p.getString(KEY_NAME, "Юрец");
            role = p.getString(KEY_ROLE, "Главный псих саги");
            photo = p.getString(KEY_PHOTO, "characters/yurec.jpg");
            cid = p.getString(KEY_ID, "yurec");
        }
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_hero);
        rv.setTextViewText(R.id.widget_hero_name, name);
        rv.setTextViewText(R.id.widget_hero_role, role == null ? "" : role);
        Bitmap bmp = loadPhoto(ctx, photo);
        if (bmp != null) rv.setImageViewBitmap(R.id.widget_hero_photo, bmp);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setAction("ru.yurec.xuec.ROUTE");
        open.putExtra("open", "route");
        open.putExtra("route", "/characters/" + (cid == null ? "yurec" : cid));
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        rv.setOnClickPendingIntent(R.id.widget_hero_root, PendingIntent.getActivity(ctx, 81, open, flags));
        mgr.updateAppWidget(id, rv);
    }

    private static void pick(Context ctx, boolean force) {
        SharedPreferences p = prefs(ctx);
        if (!force && p.getString(KEY_NAME, "").length() > 0) return;
        List<String[]> all = load(ctx);
        if (all.isEmpty()) {
            p.edit().putString(KEY_ID, "yurec")
                    .putString(KEY_NAME, "Юрец")
                    .putString(KEY_ROLE, "Главный псих саги")
                    .putString(KEY_PHOTO, "characters/yurec.jpg")
                    .apply();
            return;
        }
        String last = p.getString(KEY_ID, "");
        List<String[]> pool = new ArrayList<>();
        for (int i = 0; i < all.size(); i++) {
            if (!all.get(i)[0].equals(last)) pool.add(all.get(i));
        }
        if (pool.isEmpty()) pool = all;
        String[] row = pool.get(new Random().nextInt(pool.size()));
        p.edit().putString(KEY_ID, row[0])
                .putString(KEY_NAME, row[1])
                .putString(KEY_ROLE, row[2])
                .putString(KEY_PHOTO, row[3])
                .apply();
    }

    private static List<String[]> load(Context ctx) {
        List<String[]> out = new ArrayList<>();
        try {
            InputStream in = ctx.getAssets().open("www/characters.json");
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] tmp = new byte[4096];
            int n;
            while ((n = in.read(tmp)) > 0) buf.write(tmp, 0, n);
            in.close();
            JSONArray arr = new JSONArray(new String(buf.toByteArray(), Charset.forName("UTF-8")));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                String id = o.optString("id", "");
                String name = o.optString("name", "");
                String role = o.optString("role", "");
                if (role.length() == 0) role = o.optString("aka", "");
                String photo = o.optString("photo", "");
                int q = photo.indexOf('?');
                if (q >= 0) photo = photo.substring(0, q);
                if (photo.startsWith("/")) photo = photo.substring(1);
                if (id.length() == 0 || name.length() == 0 || photo.length() == 0) continue;
                out.add(new String[]{ id, name, role, photo });
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    private static Bitmap loadPhoto(Context ctx, String rel) {
        if (rel == null || rel.length() == 0) return null;
        try {
            InputStream in = ctx.getAssets().open("www/" + rel);
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = 4;
            Bitmap bmp = BitmapFactory.decodeStream(in, null, opts);
            in.close();
            return bmp;
        } catch (Exception e) {
            return null;
        }
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static PendingIntent tickIntent(Context ctx) {
        Intent i = new Intent(ctx, HeroWidget.class);
        i.setAction(ACTION_TICK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, 82, i, flags);
    }

    public static void schedule(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, HeroWidget.class));
            if (ids == null || ids.length == 0) {
                cancel(ctx);
                return;
            }
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            long ms = hours(ctx) * 3600L * 1000L;
            PendingIntent pi = tickIntent(ctx);
            am.cancel(pi);
            am.setInexactRepeating(
                    AlarmManager.ELAPSED_REALTIME,
                    SystemClock.elapsedRealtime() + ms,
                    ms,
                    pi);
        } catch (Exception ignored) {
        }
    }

    private static void cancel(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.cancel(tickIntent(ctx));
        } catch (Exception ignored) {
        }
    }
}
