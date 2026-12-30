package com.mistakelab.upsc;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Device-local reminders. Never changes exam eligibility, attempts or cloud data. */
public final class TestReminderReceiver extends BroadcastReceiver {
    static final String OPEN = "com.mistakelab.upsc.OPEN_SCHEDULED_TEST";
    static final String CHANNEL = "scheduled_tests";
    private static final String PREF = "scheduled_test_reminders";
    private static final int ALARM_ID = 6301;
    private static final int MAX_EVENTS = 5000;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREF, 0); }

    static boolean canNotify(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        return n != null && n.areNotificationsEnabled()
            && (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED)
            && (Build.VERSION.SDK_INT < 26 || n.getNotificationChannel(CHANNEL) == null
                || n.getNotificationChannel(CHANNEL).getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    static boolean exact(Context c) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        return a != null && (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms());
    }

    private static JSONArray pending(Context c) {
        try { return new JSONArray(prefs(c).getString("events", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    private static PendingIntent alarm(Context c) {
        return PendingIntent.getBroadcast(c, ALARM_ID, new Intent(c, TestReminderReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void createChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager n = c.getSystemService(NotificationManager.class);
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Scheduled test reminders", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Advance reminders, official test openings and practice releases");
            channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            n.createNotificationChannel(channel);
        }
    }

    static synchronized String settings(Context c) {
        try {
            return new JSONObject().put("enabled", prefs(c).getBoolean("enabled", false))
                .put("permission", canNotify(c)).put("exact", exact(c))
                .put("count", pending(c).length()).toString();
        } catch (Exception e) { return "{}"; }
    }

    static synchronized void setEnabled(Context c, boolean on) {
        prefs(c).edit().putBoolean("enabled", on).commit();
        if (on) { createChannel(c); reschedule(c); }
        else clear(c);
    }

    static synchronized void clear(Context c) {
        prefs(c).edit().remove("events").remove("owner").commit();
        AlarmManager a = c.getSystemService(AlarmManager.class);
        if (a != null) a.cancel(alarm(c));
        // Clear only test notifications, not revision or other app notifications.
        NotificationManager n = c.getSystemService(NotificationManager.class);
        if (n != null)
            for (android.service.notification.StatusBarNotification item : n.getActiveNotifications())
                if (item.getTag() != null && item.getTag().startsWith("scheduled-test:")) n.cancel(item.getTag(), item.getId());
    }

    /**
     * Reconcile a fully loaded workspace. Keep already scheduled, still relevant events
     * if Android delayed an alarm. Never replay previously delivered or newly past events.
     */
    static synchronized boolean replace(Context c, String raw) {
        if (!prefs(c).getBoolean("enabled", false)) return false;
        if (raw == null || raw.length() > 4_000_000) return false;
        try {
            JSONObject snapshot = new JSONObject(raw);
            String owner = snapshot.getString("owner");
            JSONArray incoming = snapshot.getJSONArray("events");
            if (owner.isEmpty() || owner.length() > 512 || incoming.length() > MAX_EVENTS) return false;
            Set<String> old = new HashSet<>();
            String previousOwner = prefs(c).getString("owner", "");
            JSONArray previous = pending(c);
            if (owner.equals(previousOwner)) {
                for (int i = 0; i < previous.length(); i++) old.add(previous.getJSONObject(i).getString("id"));
            }
            Set<String> seen = new HashSet<>();
            JSONArray next = new JSONArray();
            long now = System.currentTimeMillis();
            for (int i = 0; i < incoming.length(); i++) {
                JSONObject event = incoming.getJSONObject(i);
                String id = event.getString("id");
                String schedule = event.getString("scheduleId");
                String title = event.getString("title");
                String body = event.getString("body");
                long at = event.getLong("at"), expires = event.getLong("expires");
                if (id.isEmpty() || id.length() > 512 || schedule.isEmpty() || schedule.length() > 256
                    || title.isEmpty() || title.length() > 180 || body.isEmpty() || body.length() > 400
                    || at <= 0 || expires <= at || !seen.add(id)) return false;
                if (expires > now && (at > now || old.contains(id))) next.put(event);
            }
            if (!owner.equals(previousOwner)) clear(c);
            if (!prefs(c).edit().putString("owner", owner).putString("events", next.toString()).commit()) return false;
            reschedule(c);
            return true;
        } catch (Exception e) { return false; }
    }

    static synchronized void reschedule(Context c) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        if (a == null) return;
        PendingIntent pi = alarm(c);
        a.cancel(pi);
        if (!prefs(c).getBoolean("enabled", false)) return;
        long earliest = Long.MAX_VALUE;
        JSONArray list = pending(c);
        for (int i = 0; i < list.length(); i++) {
            JSONObject e = list.optJSONObject(i);
            if (e != null) earliest = Math.min(earliest, e.optLong("at", Long.MAX_VALUE));
        }
        if (earliest == Long.MAX_VALUE) return;
        long when = Math.max(System.currentTimeMillis() + 100, earliest);
        try {
            if (exact(c)) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        } catch (SecurityException revoked) {
            a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        }
    }

    @Override public void onReceive(Context c, Intent intent) { deliver(c); }

    private static synchronized void deliver(Context c) {
        if (!prefs(c).getBoolean("enabled", false)) return;
        long now = System.currentTimeMillis();
        JSONArray list = pending(c), future = new JSONArray();
        Map<String, JSONObject> due = new HashMap<>();
        for (int i = 0; i < list.length(); i++) {
            JSONObject e = list.optJSONObject(i);
            if (e == null) continue;
            if (e.optLong("at") > now) { future.put(e); continue; }
            if (e.optLong("expires") <= now) continue;
            String key = e.optString("scheduleId");
            JSONObject old = due.get(key);
            if (old == null || e.optLong("at") > old.optLong("at")) due.put(key, e);
        }
        if (!prefs(c).edit().putString("events", future.toString()).commit()) { reschedule(c); return; }
        reschedule(c);
        if (!canNotify(c)) return;
        createChannel(c);
        for (JSONObject e : due.values()) notifyTest(c, e);
    }

    private static void notifyTest(Context c, JSONObject e) {
        String id = e.optString("scheduleId");
        Intent open = new Intent(c, MainActivity.class).setAction(OPEN)
            .setData(Uri.parse("mistakelab://scheduled-test/" + Uri.encode(id)))
            .putExtra("testScheduleId", id)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        builder.setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(e.optString("title")).setContentText(e.optString("body"))
            .setStyle(new Notification.BigTextStyle().bigText(e.optString("body")))
            .setContentIntent(pi).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setPriority(Notification.PRIORITY_HIGH);
        if (Build.VERSION.SDK_INT >= 26) builder.setTimeoutAfter(Math.max(1, e.optLong("expires") - System.currentTimeMillis()));
        try { c.getSystemService(NotificationManager.class).notify("scheduled-test:" + id, ALARM_ID, builder.build()); }
        catch (SecurityException ignored) { /* User disabled notifications. */ }
    }
}
