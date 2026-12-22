package ru.yurec.xuec;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** Короткий проигрыватель виджета. На API 34 нужен тип mediaPlayback. */
public class VoiceService extends Service {
    public static final String ACTION_PLAY = "ru.yurec.xuec.VOICE_PLAY";
    private static final String CH = "yurec_voice";
    private static final int NOTE = 77;
    private static List<String[]> cache;
    private MediaPlayer player;
    private int gen;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startFg();
        playRandom();
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopPlayer();
        super.onDestroy();
    }

    private void startFg() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(CH, "Голос двора", NotificationManager.IMPORTANCE_LOW);
                ch.setSound(null, null);
                ch.enableVibration(false);
                ch.setShowBadge(false);
                nm.createNotificationChannel(ch);
            }
        }
        Notification n = new NotificationCompat.Builder(this, CH)
                .setSmallIcon(icon())
                .setContentTitle("Голос двора")
                .setContentText("Случайная реплика")
                .setSilent(true)
                .setOngoing(true)
                .build();
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTE, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTE, n);
        }
    }

    // Тот же png, что у стука. Не mipmap: там с 2.02 адаптивная иконка лаунчера.
    private int icon() {
        int id = getResources().getIdentifier("ic_launcher", "drawable", getPackageName());
        return id != 0 ? id : android.R.drawable.ic_media_play;
    }

    private void playRandom() {
        final int mine = ++gen;
        stopPlayer();
        List<String[]> clips = clips();
        if (clips.isEmpty()) {
            VoiceWidget.showLine(this, "Голосов нет");
            finishQuiet(mine);
            return;
        }
        String[] pick = clips.get(new Random().nextInt(clips.size()));
        VoiceWidget.showLine(this, pick[0]);
        try {
            File file = dump(pick[1]);
            MediaPlayer mp = new MediaPlayer();
            player = mp;
            mp.setDataSource(file.getAbsolutePath());
            mp.setOnCompletionListener(done -> {
                if (mine != gen) return;
                stopPlayer();
                finishQuiet(mine);
            });
            mp.setOnErrorListener((p, a, b) -> {
                if (mine == gen) {
                    stopPlayer();
                    finishQuiet(mine);
                }
                return true;
            });
            mp.prepare();
            mp.start();
        } catch (Exception e) {
            finishQuiet(mine);
        }
    }

    private void finishQuiet(int mine) {
        if (mine != gen) return;
        try {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
    }

    private void stopPlayer() {
        if (player == null) return;
        try { player.stop(); } catch (Exception ignored) {}
        try { player.release(); } catch (Exception ignored) {}
        player = null;
    }

    private File dump(String asset) throws Exception {
        File out = new File(getCacheDir(), "voice-now.mp3");
        InputStream in = getAssets().open(asset);
        FileOutputStream fos = new FileOutputStream(out);
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) fos.write(buf, 0, n);
        fos.close();
        in.close();
        return out;
    }

    private List<String[]> clips() {
        if (cache != null) return cache;
        cache = new ArrayList<>();
        try {
            InputStream in = getAssets().open("www/data.js");
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] tmp = new byte[4096];
            int n;
            while ((n = in.read(tmp)) > 0) buf.write(tmp, 0, n);
            in.close();
            String s = new String(buf.toByteArray(), Charset.forName("UTF-8"));
            int mark = s.indexOf("window.YUREC_QUOTES=");
            if (mark < 0) return cache;
            int start = s.indexOf('[', mark);
            if (start < 0) return cache;
            int depth = 0;
            int end = -1;
            for (int i = start; i < s.length(); i++) {
                char c = s.charAt(i);
                if (c == '[') depth++;
                else if (c == ']') {
                    depth--;
                    if (depth == 0) { end = i; break; }
                }
            }
            if (end < 0) return cache;
            JSONArray arr = new JSONArray(s.substring(start, end + 1));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                String src = o.optString("src", "");
                String file = o.optString("file", "");
                if (src.length() == 0 || src.charAt(0) != '/') continue;
                String label = labelOf(file);
                cache.add(new String[]{ label, "www" + src });
            }
        } catch (Exception ignored) {
        }
        return cache;
    }

    private static String labelOf(String file) {
        String base = file == null ? "" : file.replaceAll("(?i)\\.mp3$", "");
        int dash = base.indexOf(" - ");
        if (dash < 0) return base.length() == 0 ? "Голос двора" : base;
        return base.substring(0, dash).trim() + " · " + base.substring(dash + 3).trim();
    }
}
