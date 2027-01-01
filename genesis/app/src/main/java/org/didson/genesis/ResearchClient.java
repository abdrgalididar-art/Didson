package org.didson.genesis;

import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayDeque;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import javax.net.ssl.HttpsURLConnection;

// The WebView stays network-blocked. Only enum indices cross the bridge.
// The returned bytes are decoded as data by the foreground research module.
final class ResearchClient {
    private static final String[][] TERMS = {
        {"корзина", "переноска продуктов", "плетёная корзина"},
        {"сосуд для воды", "кувшин", "переноска воды"},
        {"лесопилка", "столярный верстак", "пилорама"},
        {"гамак", "навес", "скамья"},
        {"грифельная доска", "берестяные грамоты", "школьная доска"}
    };
    private static final String[] MATERIALS = {"лозы", "коры", "тростника", "дерева", "глины", "ткани"};
    private static final int LIMIT = 100000;
    private final Consumer<String> send;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ArrayDeque<Long> recent = new ArrayDeque<>();
    private int current;
    private boolean active;
    private HttpsURLConnection connection;

    ResearchClient(Consumer<String> send) { this.send = send; }

    static String query(int task, int variant, int material) {
        if (task < 0 || task >= TERMS.length || variant < 0 || variant >= TERMS[task].length ||
                material < -1 || material >= MATERIALS.length || (task >= 2 && material != -1)) return null;
        return TERMS[task][variant] + (material < 0 ? "" : " из " + MATERIALS[material]);
    }
    synchronized boolean start(int ticket, int task, int variant, int material) {
        String words = query(task, variant, material);
        if (!active || ticket <= 0 || current != 0 || words == null || worker.isShutdown()) return false;
        long now = android.os.SystemClock.elapsedRealtime();
        while (!recent.isEmpty() && now - recent.peekFirst() >= 86400000L) recent.removeFirst();
        if (recent.size() >= 10 || (!recent.isEmpty() && now - recent.peekLast() < 30000L)) return false;
        recent.add(now);
        current = ticket;
        worker.execute(() -> fetch(ticket, words));
        return true;
    }
    private void fetch(int ticket, String words) {
        String data = "";
        HttpsURLConnection c = null;
        try {
            String uri = "https://ru.wikipedia.org/w/api.php?action=query&format=json&formatversion=2"
                + "&generator=search&gsrnamespace=0&gsrsearch=" + URLEncoder.encode(words, "UTF-8")
                + "&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&exchars=900&exlimit=5";
            c = (HttpsURLConnection) new URL(uri).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setConnectTimeout(4000);
            c.setReadTimeout(4500);
            c.setRequestProperty("User-Agent","GenesisLearning/1.0 (https://github.com/abdrgalididar-art/Didson) Android");
            c.setRequestProperty("Accept","application/json");
            synchronized (this) {
                if (current != ticket || !active) return;
                connection = c;
            }
            if (c.getResponseCode() != 200 || c.getContentLengthLong() > LIMIT ||
                c.getContentType() == null || !c.getContentType().toLowerCase(Locale.ROOT).startsWith("application/json"))
                throw new IOException("No public extract");
            try (InputStream input = c.getInputStream(); ByteArrayOutputStream buf = new ByteArrayOutputStream()) {
                byte[] block = new byte[4096];
                int size;
                while ((size = input.read(block)) != -1) {
                    if (buf.size() + size > LIMIT) throw new IOException("Extract limit");
                    synchronized (this) { if (current != ticket || !active) return; }
                    buf.write(block, 0, size);
                }
                data = Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP);
            }
        } catch (Exception ignored) {
            // Network failure is local to this query. The game has offline notes.
        } finally {
            if (c != null) c.disconnect();
            synchronized (this) {
                if (connection == c) connection = null;
                if (current == ticket && active) {
                    current = 0;
                    send.accept("window.EgoField&&window.EgoField.receive(" + ticket + ",'" + data + "')");
                }
            }
        }
    }
    synchronized void cancel() {
        current = 0;
        HttpsURLConnection c = connection;
        connection = null;
        if (c != null) c.disconnect();
    }
    synchronized void pause() { active = false; cancel(); }
    synchronized void resume() { active = true; }
    synchronized void close() { pause(); worker.shutdownNow(); }
}
