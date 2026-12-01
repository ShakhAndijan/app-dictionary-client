package com.example.dictionary.model;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Daily goals for the study modules other than words (words keep {@link AppUser#getDailyGoal()}).
 * Stored on the user as "course.GRAMMAR=3,frontend.labs=10"; a missing key falls back to its default.
 * A target of 0 switches that goal off.
 */
public final class StudyGoals {

    /** Key, default, maximum. The order is the order the web page shows them in. */
    private static final Object[][] SPEC = {
            {"course.GRAMMAR", 3, 10},
            {"course.READING", 1, 10},
            {"course.LISTENING", 1, 10},
            {"course.WRITING", 1, 10},
            {"frontend.lessons", 1, 10},
            {"frontend.labs", 10, 50},
    };

    private StudyGoals() {
    }

    public static Map<String, Integer> defaults() {
        Map<String, Integer> map = new LinkedHashMap<>();
        for (Object[] s : SPEC) map.put((String) s[0], (Integer) s[1]);
        return map;
    }

    /** Null when the key is unknown. */
    public static Integer max(String key) {
        for (Object[] s : SPEC) if (s[0].equals(key)) return (Integer) s[2];
        return null;
    }

    public static Map<String, Integer> parse(String stored) {
        Map<String, Integer> map = defaults();
        if (stored == null || stored.isBlank()) return map;
        for (String part : stored.split(",")) {
            int eq = part.indexOf('=');
            if (eq < 0) continue;
            String key = part.substring(0, eq).trim();
            Integer max = max(key);
            if (max == null) continue;
            try {
                int v = Integer.parseInt(part.substring(eq + 1).trim());
                map.put(key, Math.max(0, Math.min(max, v)));
            } catch (NumberFormatException ignored) {
                // keep the default
            }
        }
        return map;
    }

    public static String format(Map<String, Integer> goals) {
        StringBuilder sb = new StringBuilder();
        goals.forEach((k, v) -> {
            if (sb.length() > 0) sb.append(',');
            sb.append(k).append('=').append(v);
        });
        return sb.toString();
    }
}
