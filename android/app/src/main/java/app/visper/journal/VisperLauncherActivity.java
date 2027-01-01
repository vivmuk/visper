package app.visper.journal;

import android.content.Intent;
import android.net.Uri;
import android.util.Patterns;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

import java.util.regex.Matcher;

/**
 * Trusted Web Activity launcher for Visper.
 *
 * Launches https://visper.up.railway.app/ fullscreen (once Digital Asset Links
 * verify), routes launcher shortcuts to the matching tab, and accepts text/URLs
 * shared from other Android apps directly into Write or Link.
 */
public class VisperLauncherActivity extends LauncherActivity {
    private static final String BASE_URL = "https://visper.up.railway.app/";

    @Override
    protected Uri getLaunchingUrl() {
        Intent intent = getIntent();
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String type = intent.getType();
            if (type != null && type.startsWith("text/")) {
                String shared = intent.getStringExtra(Intent.EXTRA_TEXT);
                if (shared != null && !shared.trim().isEmpty()) {
                    String trimmed = shared.trim();
                    String extractedUrl = extractSoleUrl(trimmed);
                    if (extractedUrl != null) {
                        return Uri.parse(BASE_URL)
                                .buildUpon()
                                .appendQueryParameter("shared_url", extractedUrl)
                                .fragment("link")
                                .build();
                    }
                    return Uri.parse(BASE_URL)
                            .buildUpon()
                            .appendQueryParameter("shared_text", trimmed)
                            .fragment("write")
                            .build();
                }
            }
        }
        return super.getLaunchingUrl();
    }

    /**
     * Returns the URL if the shared payload is just a link (or a title + link
     * as browsers commonly share), so links open directly in the Link tab.
     */
    private static String extractSoleUrl(String text) {
        if (text.startsWith("http://") || text.startsWith("https://")) {
            if (!text.contains(" ") && !text.contains("\n")) {
                return text;
            }
        }
        Matcher matcher = Patterns.WEB_URL.matcher(text);
        if (matcher.find()) {
            String candidate = matcher.group();
            if (candidate != null && (candidate.startsWith("http://") || candidate.startsWith("https://"))) {
                String remainder = text.replace(candidate, "").trim();
                if (remainder.length() <= 140) {
                    return candidate;
                }
            }
        }
        return null;
    }
}
