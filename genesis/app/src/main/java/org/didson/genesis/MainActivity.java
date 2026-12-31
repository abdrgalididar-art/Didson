package org.didson.genesis;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import org.json.JSONObject;
import org.json.JSONArray;
import org.didson.genesis.phone.BranchBuilder;
import org.json.JSONTokener;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

public class MainActivity extends Activity {
    static { System.loadLibrary("ego_native"); }
    private native byte[] nativeGenerate(String path, byte[] prompt, int threads, byte[] instruction);
    private native String nativeInspect(String path);
    private native void nativeStop();
    private native float[] nativeEmbed(String path, byte[] input, int threads);
    private final EgoRecall recall = new EgoRecall();
    public void onNativeProgress(byte[] ignored) {}

    private static final int MODEL = 41, EXPORT = 42, IMPORT = 43, WORKSHOP = 44, BRANCH = 45;
    private final AtomicBoolean building = new AtomicBoolean();
    private static final int MAX_WORLD = 2 * 1024 * 1024;
    private static final String START = "file:///android_asset/index.html";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService storage = Executors.newSingleThreadExecutor();
    private final AtomicBoolean busy = new AtomicBoolean();
    private final AtomicReference<String> chatId = new AtomicReference<>();
    private volatile String runningChat;
    private volatile boolean closed, enabled, importing;
    private WebView web;

    private File model() { return new File(getFilesDir(), "model.gguf"); }

    private void evaluate(String js) {
        runOnUiThread(() -> { if (!closed) web.evaluateJavascript(js, null); });
    }
    private void status(String message, boolean quiet) {
        evaluate("window.genesisStatus && window.genesisStatus(" + JSONObject.quote(message) + "," + quiet + ")");
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        enabled = getPreferences(MODE_PRIVATE).getBoolean("enabled", true);
        int bg = Color.rgb(11,21,26);
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) Toast.makeText(MainActivity.this, "Не удалось открыть мир", Toast.LENGTH_LONG).show();
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "GenesisAI");
        setContentView(web);
        web.loadUrl(START);
    }

    private void selectFile(int action) {
        runOnUiThread(() -> {
            if (closed) return;
            Intent i = new Intent(action == EXPORT || action == WORKSHOP || action == BRANCH ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(action == BRANCH ? "application/vnd.android.package-archive" : action == WORKSHOP ? "text/html" : action == EXPORT ? "application/json" : "*/*");
            if (action == BRANCH) i.putExtra(Intent.EXTRA_TITLE, "Genesis-Branch.apk");
            if (action == WORKSHOP) i.putExtra(Intent.EXTRA_TITLE, "Genesis-" + BuildConfig.VERSION_NAME + "-EGO.html");
            if (action == EXPORT) i.putExtra(Intent.EXTRA_TITLE, "genesis-world-" + BuildConfig.VERSION_NAME + ".json");
            try { startActivityForResult(i, action); }
            catch (RuntimeException e) { status("Не удалось открыть выбор файла", false); }
        });
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (closed || res != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if(req==BRANCH){
            storage.execute(()->{
                boolean ok=false;
                try{
                    File apk=BranchBuilder.last(this);
                    String hash=new JSONObject(getPreferences(MODE_PRIVATE).getString("branch700","")).getString("sha");
                    if(!BranchBuilder.hash(apk).equals(hash))throw new IOException("Changed build");
                    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                        if(out==null)throw new IOException();
                        Files.copy(apk.toPath(),out);ok=true;
                    }
                }catch(Exception e){android.util.Log.e("GenesisBuild","Cannot save lab file",e);}
                evaluate("window.genesisSaved && window.genesisSaved("+ok+")");
            });
            return;
        }
        if (req == IMPORT) storage.execute(() -> readWorld(uri));
        if (req == EXPORT || req == WORKSHOP) {
            web.evaluateJavascript(req == WORKSHOP ? "window.buildWorkshop && window.buildWorkshop()" : "window.exportWorld && window.exportWorld()", value -> {
                if (!closed) storage.execute(() -> writeWorld(uri, value, req == WORKSHOP));
            });
        }
        if (req == MODEL && !importing) {
            importing = true;
            status("Проверяю файл GGUF. Прежняя модель сохранена до конца проверки.", false);
            worker.execute(() -> importModel(uri));
        }
    }

    private void readWorld(Uri uri) {
        try (InputStream in = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (in == null) throw new IOException();
            byte[] block = new byte[8192];
            int n;
            while ((n = in.read(block)) != -1) {
                if (out.size() + n > MAX_WORLD) throw new IOException();
                out.write(block, 0, n);
            }
            String raw = new String(out.toByteArray(), StandardCharsets.UTF_8);
            String js = "window.importWorld && window.importWorld(" + JSONObject.quote(raw) + ")";
            runOnUiThread(() -> {
                if (!closed) web.evaluateJavascript(js, result -> status("true".equals(result)
                    ? "Мир восстановлен" : "Копия отклонена. Текущий мир сохранён.", false));
            });
        } catch (Exception e) { status("Не удалось прочитать мир. Нужен файл JSON до 2 МБ.", false); }
    }

    // Bundle only local game assets. No arbitrary paths or imported scripts.
    private String portable(String document) throws IOException {
        final String mark = "/*__GENESIS_RUNTIME_500__*/";
        int split = document.indexOf(mark);
        if (!document.startsWith("<!doctype html>") || split < 0) throw new IOException();
        StringBuilder result = new StringBuilder(document.substring(0, split));
        final String[] assets = "commons trails horizons artels ego-forecast ego-policy ego-kernel ego-sensor ego-route ego-synth ego-born ego-forge ego-city ego ego-dispatch ego-shipyard ego-ferry united ego-portable ego-village".split(" ");
        byte[] buf = new byte[16384];
        for (int i = 0; i < assets.length; i++) {
            if (i > 0) result.append("\n;\n");
            try (InputStream in = getAssets().open("ui/" + assets[i] + ".js");
                 ByteArrayOutputStream body = new ByteArrayOutputStream()) {
                int n;
                while ((n = in.read(buf)) != -1) body.write(buf, 0, n);
                result.append(body.toString("UTF-8"));
            }
        }
        return result.append(document.substring(split + mark.length())).toString();
    }

    private void writeWorld(Uri uri, String value, boolean app) {
        try {
            Object decoded = new JSONTokener(value).nextValue();
            if (!(decoded instanceof String)) throw new IOException();
            String text = (String) decoded;
            byte[] bytes = (app ? portable(text) : text).getBytes(StandardCharsets.UTF_8);
            if (bytes.length > MAX_WORLD) throw new IOException();
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            }
            status(app ? "Мини-приложение сохранено. Откройте HTML в браузере." : "Копия мира записана в файл", false);
        } catch (Exception e) { status(app ? "Не удалось записать приложение" : "Ошибка записи копии мира", false); }
    }

    private void importModel(Uri uri) {
        recall.reset();
        File tmp = new File(getFilesDir(), "model.tmp");
        String message = "Не удалось загрузить GGUF. Проверьте формат и свободное место.";
        try {
            try (InputStream in = getContentResolver().openInputStream(uri);
                 FileOutputStream out = new FileOutputStream(tmp)) {
                if (in == null) throw new IOException();
                byte[] header = new byte[4];
                new DataInputStream(in).readFully(header);
                if (!Arrays.equals(header, new byte[]{71,71,85,70})) throw new IOException();
                out.write(header);
                byte[] block = new byte[262144];
                long total = 4;
                int n;
                while ((n = in.read(block)) != -1) {
                    if (closed || (total += n) > 8L * 1024 * 1024 * 1024) throw new IOException();
                    out.write(block, 0, n);
                }
                out.getFD().sync();
            }
            if (closed) return;
            // Inspect also invalidates the old native model cache, even when both paths are model.gguf.
            String desc = nativeInspect(tmp.getAbsolutePath());
            if (closed || desc == null || desc.startsWith("Не удалось загрузить")) throw new IOException();
            Files.move(tmp.toPath(), model().toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            message = enabled ? "Модель GGUF подключена" : "GGUF сохранена. Включите модель в настройках.";
        } catch (Exception e) {
            if (model().isFile()) message = "Новая модель отклонена. Прежний файл сохранён.";
        } finally {
            tmp.delete();
            importing = false;
            status(message, false);
        }
    }

    public class Bridge {
        @JavascriptInterface public int route700(String raw) {
            if (raw == null || raw.length() > 24000) return -1;
            try {
                JSONArray a=new JSONArray(raw);
                if(a.length()>112)return -1;
                int[] x=new int[16];int best=-1,rank=Integer.MIN_VALUE;
                for(int i=0;i<a.length();i++){
                    JSONArray row=a.getJSONArray(i);
                    if(row.length()!=16)return -1;
                    for(int j=0;j<16;j++){
                        x[j]=row.getInt(j);
                        if(x[j]<0||x[j]>100000)return -1;
                    }
                    int score=EgoDispatch.score(x);
                    if(score>rank){best=i;rank=score;}
                }
                return best;
            }catch(Exception e){return -1;}
        }
        @JavascriptInterface public int revision700(){return EgoDispatch.REVISION;}
        @JavascriptInterface public String lastBranch(){
            if(!BranchBuilder.last(MainActivity.this).isFile())return "";
            return getPreferences(MODE_PRIVATE).getString("branch700","");
        }
        @JavascriptInterface public void saveBranch(){
            if(!building.get()&&!lastBranch().isEmpty())selectFile(BRANCH);
        }
        @JavascriptInterface public boolean buildBranch(int revision,String raw) {
            if(closed||raw==null||raw.length()>340||revision<1||revision>999999||!building.compareAndSet(false,true))return false;
            try {
                JSONArray list=new JSONArray(raw);
                if(list.length()<1||list.length()>67)throw new IllegalArgumentException();
                final int[] tape=new int[list.length()];
                for(int i=0;i<tape.length;i++){
                    Object op=list.get(i);
                    if(!(op instanceof Integer))throw new IllegalArgumentException();
                    tape[i]=(Integer)op;
                }
                BranchBuilder.source(revision,tape);
                storage.execute(()->{
                    String receipt="";
                    try{
                        String hash=BranchBuilder.build(MainActivity.this,revision,tape);
                        receipt=new JSONObject().put("revision",revision).put("tape",list).put("sha",hash)
                          .put("size",BranchBuilder.last(MainActivity.this).length()).toString();
                        getPreferences(MODE_PRIVATE).edit().putString("branch700",receipt).commit();
                    }catch(Exception | LinkageError e){android.util.Log.e("GenesisBuild","Could not build the offline branch",e);}
                    finally{building.set(false);}
                    evaluate("window.genesisBuilt && window.genesisBuilt("+JSONObject.quote(receipt)+")");
                });
                return true;
            }catch(Exception e){building.set(false);return false;}
        }

        @JavascriptInterface public void exportWorkshop() { selectFile(WORKSHOP); }
        @JavascriptInterface public void exportBackup() { selectFile(EXPORT); }
        @JavascriptInterface public void importBackup() { selectFile(IMPORT); }
        @JavascriptInterface public void pickModel() {
            if (!importing) selectFile(MODEL);
            else status("Дождитесь окончания проверки GGUF", false);
        }
        @JavascriptInterface public boolean hasModel() { return model().isFile(); }
        @JavascriptInterface public boolean isModelEnabled() { return enabled; }
        @JavascriptInterface public void setModelEnabled(boolean value) {
            enabled = value;
            getPreferences(MODE_PRIVATE).edit().putBoolean("enabled", value).apply();
            if (!value) nativeStop();
        }
        @JavascriptInterface public boolean ready() { return enabled && !closed && !importing && hasModel(); }
        // Main world requests are independent of classical actions and user chat.
        // Only a recognized A-F decision or a small expression can cross back.
        @JavascriptInterface public boolean think(String id, String raw) {
            if (!ready() || id == null || !id.matches("ego-[0-9]{1,12}") || raw == null ||
                raw.length()>2300 || chatId.get()!=null || !busy.compareAndSet(false,true)) return false;
            try {
                worker.execute(() -> {
                    String response="", mode="empty";
                    try {
                        if (!ready()) return;
                        JSONObject job = new JSONObject(raw);
                        String kind = job.getString("kind");
                        boolean code = "CODE".equals(kind);
                        if (!code && !"PLAN".equals(kind)) return;
                        String who = code ? "developer" : job.getString("id");
                        if (!code && !who.matches("A|B|[UCI][0-9]{1,7}|P[012]")) return;
                        String context = job.getString("context");
                        if (context.length()>440) return;
                        org.json.JSONArray lines = job.getJSONArray("records");
                        java.util.List<String> facts = new java.util.ArrayList<>();
                        for (int i=0;i<Math.min(lines.length(),6);i++) {
                            String fact=lines.getString(i);
                            if (fact.length()<=150) facts.add(fact.replace('<',' ').replace('>',' '));
                        }
                        String path = model().getAbsolutePath();
                        EgoRecall.Result recalled = recall.retrieve(who, context, facts, value ->
                            ready() ? nativeEmbed(path,value.getBytes(StandardCharsets.UTF_8),3) : null);
                        if (!ready()) return;
                        mode=recalled.mode;
                        String prompt = context + "\n" + recalled.text;
                        byte[] rawAnswer=nativeGenerate(path,prompt.getBytes(StandardCharsets.UTF_8),4,
                            EgoRecall.instruction(code).getBytes(StandardCharsets.UTF_8));
                        if (rawAnswer != null && ready()) response=EgoRecall.reply(new String(rawAnswer,StandardCharsets.UTF_8),code);
                    } catch (Exception unavailable) { response=""; }
                    finally {
                        busy.set(false);
                        evaluate("window.egoResult && window.egoResult("+JSONObject.quote(id)+","+
                            JSONObject.quote(response)+","+JSONObject.quote(mode)+")");
                    }
                });
                return true;
            } catch (RuntimeException stopped) { busy.set(false);return false; }
        }
        @JavascriptInterface public boolean decide(String id, String snapshot) {
            return submit(DecisionProtocol.Mode.ACTION, id, snapshot);
        }
        @JavascriptInterface public boolean chooseGoal(String id, String snapshot) {
            return submit(DecisionProtocol.Mode.GOAL, id, snapshot);
        }
        @JavascriptInterface public boolean reviewGoal(String id, String snapshot) {
            return submit(DecisionProtocol.Mode.REVIEW, id, snapshot);
        }
        // The executor serializes chat and autonomous decisions against one native model.
        // A chat may wait behind a running decision, but a second chat cannot enter the queue.
        @JavascriptInterface public boolean chat(String id, String envelope) {
            if (!ready() || !DialogueProtocol.valid(id, envelope) || !chatId.compareAndSet(null, id)) return false;
            try {
                worker.execute(() -> {
                    String answer = "";
                    try {
                        runningChat = id;
                        if (!ready() || !id.equals(chatId.get())) return;
                        byte[] prompt = DialogueProtocol.content(envelope).getBytes(StandardCharsets.UTF_8);
                        byte[] instruction = DialogueProtocol.instruction().getBytes(StandardCharsets.UTF_8);
                        byte[] raw = nativeGenerate(model().getAbsolutePath(), prompt, 4, instruction);
                        if (raw != null && ready()) answer = DialogueProtocol.reply(new String(raw, StandardCharsets.UTF_8));
                    } catch (Exception ignored) {
                        // The view retains the question and can always answer using local simulation data.
                    } finally {
                        runningChat = null;
                        if (chatId.compareAndSet(id, null)) {
                            evaluate("window.genesisReply && window.genesisReply(" + JSONObject.quote(id)
                                + "," + JSONObject.quote(answer) + ")");
                        }
                    }
                });
                return true;
            } catch (RuntimeException e) { chatId.compareAndSet(id, null); return false; }
        }
        @JavascriptInterface public void cancelChat(String id) {
            String active = chatId.get();
            if (active != null && active.equals(id) && chatId.compareAndSet(active, null)
                    && active.equals(runningChat)) nativeStop();
        }
        private boolean submit(DecisionProtocol.Mode mode, String id, String snapshot) {
            if (!ready() || chatId.get() != null || !DecisionProtocol.validRequest(id, snapshot) || !busy.compareAndSet(false, true)) return false;
            try {
                worker.execute(() -> {
                    String choice = "", reason = "";
                    String callback = mode == DecisionProtocol.Mode.GOAL ? "applyGoalAI"
                        : mode == DecisionProtocol.Mode.REVIEW ? "applyReviewAI" : "applyAI";
                    String label = mode == DecisionProtocol.Mode.GOAL ? "Цель"
                        : mode == DecisionProtocol.Mode.REVIEW ? "Оценка" : "Стратегия";
                    try {
                        if (!ready()) return;
                        status("Нейросеть анализирует " + id, true);
                        String prompt = DecisionProtocol.prompt(mode, snapshot);
                        byte[] raw = nativeGenerate(model().getAbsolutePath(), prompt.getBytes(StandardCharsets.UTF_8), 4, null);
                        DecisionProtocol.Result result = DecisionProtocol.parse(mode, raw == null ? null : new String(raw, StandardCharsets.UTF_8));
                        if (enabled) {
                            choice = result.choice;
                            reason = result.reason;
                            status(choice.isEmpty() ? "Ответ отклонён. Действует алгоритм." : label + " " + id + " · " + choice, true);
                        }
                    } catch (Exception e) { status("Ошибка модели. Действует алгоритм.", true); }
                    finally {
                        busy.set(false);
                        evaluate("window." + callback + "(" + JSONObject.quote(id) + "," + JSONObject.quote(choice) + "," + JSONObject.quote(reason) + ")");
                    }
                });
                return true;
            } catch (RuntimeException e) { busy.set(false); return false; }
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBackGenesis && window.goBackGenesis()", handled -> {
            if (!closed && !"true".equals(handled)) super.onBackPressed();
        });
    }
    @Override protected void onPause() {
        evaluate("window.spanLeave ? window.spanLeave('android') : window.persistWorld && window.persistWorld()");
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
        evaluate("window.spanReturn && window.spanReturn('android')");
    }
    @Override protected void onDestroy() {
        closed = true;
        nativeStop();
        worker.shutdown();
        storage.shutdown();
        web.removeJavascriptInterface("GenesisAI");
        web.destroy();
        super.onDestroy();
    }
}
