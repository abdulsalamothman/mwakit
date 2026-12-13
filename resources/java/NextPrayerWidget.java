package com.mawaqit.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Home screen widget: shows the next prayer.
 * The app writes the next three days of prayer times to its Preferences ("widgetData");
 * the widget picks the first one still ahead, and asks to be refreshed just after it.
 */
public class NextPrayerWidget extends AppWidgetProvider {

    static final String ACTION_TICK = "com.mawaqit.app.WIDGET_TICK";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        updateAll(context, manager, ids);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_TICK.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, NextPrayerWidget.class));
            updateAll(context, manager, ids);
        }
    }

    static void updateAll(Context context, AppWidgetManager manager, int[] ids) {
        String name = "—";
        String time = "افتح التطبيق";
        String place = "";
        long nextAt = 0;
        long now = System.currentTimeMillis();

        try {
            SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            String json = prefs.getString("widgetData", null);
            if (json != null) {
                JSONObject data = new JSONObject(json);
                place = data.optString("place", "");
                JSONArray items = data.getJSONArray("items");
                for (int i = 0; i < items.length(); i++) {
                    JSONObject item = items.getJSONObject(i);
                    long t = item.getLong("t");
                    if (t > now) {
                        name = item.getString("n");
                        time = item.getString("s");
                        nextAt = t;
                        break;
                    }
                }
            }
        } catch (Exception ignored) {
            // keep the defaults: the widget asks the user to open the app
        }

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_next_prayer);
        views.setTextViewText(R.id.wp_name, name);
        views.setTextViewText(R.id.wp_time, time);
        views.setTextViewText(R.id.wp_place, place);

        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            PendingIntent open = PendingIntent.getActivity(context, 0, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.wp_root, open);
        }

        for (int id : ids) {
            manager.updateAppWidget(id, views);
        }

        // refresh one minute after the prayer shown, so the next one appears
        if (nextAt > 0) {
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarms != null) {
                Intent tick = new Intent(context, NextPrayerWidget.class);
                tick.setAction(ACTION_TICK);
                PendingIntent pending = PendingIntent.getBroadcast(context, 1, tick,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                alarms.set(AlarmManager.RTC, nextAt + 60000L, pending);
            }
        }
    }
}
