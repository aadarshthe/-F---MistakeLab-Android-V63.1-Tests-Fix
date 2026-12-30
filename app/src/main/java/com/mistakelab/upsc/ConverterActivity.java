package com.mistakelab.upsc;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.*;
import org.json.JSONObject;
import org.json.JSONTokener;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.util.Locale;

/**
 * Isolated converter screen. No workspace JavaScript interfaces, database or
 * account tokens are exposed to this WebView. Only the deployed converter
 * origin/path may be navigated. Files remain under user control via SAF.
 */
public final class ConverterActivity extends androidx.activity.ComponentActivity {
    static final String URL = "https://aadarshthe.github.io/MistakeLab-PYQ-Converter/";
    private static final int PICK = 110, SAVE = 111;
    private static final int MAX_BYTES = 15 * 1024 * 1024;
    private static final int BASE64_LIMIT = (MAX_BYTES + 2) / 3 * 4;
    private static final int CHUNK = 128 * 1024;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView converter;
    private ProgressBar progress;
    private TextView status;
    private Button retry;
    private ValueCallback<Uri[]> picker;
    private byte[] pending;
    private boolean running, reading, destroyed;
    private int documentGeneration;
    private boolean dark;

    static boolean isConverter(Uri uri) {
        if (uri == null || !"https".equalsIgnoreCase(uri.getScheme())
                || !"aadarshthe.github.io".equalsIgnoreCase(uri.getHost())
                || (uri.getPort() != -1 && uri.getPort() != 443)
                || uri.getUserInfo() != null) return false;
        String path = uri.getPath();
        return path != null && (path.equals("/MistakeLab-PYQ-Converter") ||
                path.startsWith("/MistakeLab-PYQ-Converter/"))
                && !path.contains("..") && !path.contains("\\");
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private void message(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }
    private void showError(String text) {
        progress.setVisibility(View.GONE); status.setText(text); status.setVisibility(View.VISIBLE);
        retry.setVisibility(View.VISIBLE);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        dark = getIntent().getBooleanExtra("dark", false);
        final int background = dark ? 0xFF101010 : 0xFFF7F3EF;
        final int foreground = dark ? 0xFFF7F3EF : 0xFF111111;
        final int surface = dark ? 0xFF191919 : Color.WHITE;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(background);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            getWindow().setStatusBarColor(background);
            getWindow().setNavigationBarColor(background);
        }
        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL); header.setPadding(dp(10),dp(8),dp(12),dp(8));
        header.setBackgroundColor(surface);
        Button back = new Button(this); back.setText("‹"); back.setTextSize(26);
        back.setContentDescription("Back to MistakeLab"); back.setTextColor(foreground);
        back.setBackgroundColor(Color.TRANSPARENT); back.setOnClickListener(v -> finish());
        header.addView(back, new LinearLayout.LayoutParams(dp(48),dp(48)));
        ImageView logo = new ImageView(this); logo.setImageResource(R.drawable.app_icon);
        logo.setContentDescription(null);
        header.addView(logo,new LinearLayout.LayoutParams(dp(36),dp(36)));
        LinearLayout labels = new LinearLayout(this); labels.setOrientation(LinearLayout.VERTICAL);
        labels.setPadding(dp(12),0,0,0);
        TextView brand = new TextView(this); brand.setText("MistakeLab"); brand.setTextColor(foreground); brand.setTextSize(12);
        TextView title = new TextView(this); title.setText("PYQ Converter"); title.setTextColor(foreground); title.setTextSize(20);
        title.setTypeface(null,android.graphics.Typeface.BOLD);
        labels.addView(brand); labels.addView(title);
        header.addView(labels,new LinearLayout.LayoutParams(0,-2,1));
        root.addView(header,new LinearLayout.LayoutParams(-1,-2));
        progress = new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100); progress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xFFFFE59A));
        root.addView(progress,new LinearLayout.LayoutParams(-1,dp(4)));
        status = new TextView(this);status.setTextColor(foreground);status.setPadding(dp(16),dp(12),dp(16),dp(8));
        status.setVisibility(View.GONE);root.addView(status);
        retry = new Button(this);retry.setText("Retry converter");retry.setVisibility(View.GONE);
        retry.setOnClickListener(v -> {status.setVisibility(View.GONE);retry.setVisibility(View.GONE);converter.loadUrl(URL);});
        root.addView(retry);
        converter = new WebView(this); converter.setBackgroundColor(background);
        root.addView(converter,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        root.requestApplyInsets();
        androidx.core.view.WindowInsetsControllerCompat bars = androidx.core.view.WindowCompat.getInsetsController(getWindow(),root);
        bars.setAppearanceLightStatusBars(!dark);bars.setAppearanceLightNavigationBars(!dark);
        WebSettings settings = converter.getSettings();
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false); settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setUseWideViewPort(true);settings.setLoadWithOverviewMode(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(converter,false);
        converter.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                // Block redirects and other destinations, including intent:// and file://.
                if (isConverter(request.getUrl())) return false;
                if (request.isForMainFrame()) message("That link is outside the converter.");
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request) {
                Uri u=request.getUrl();
                String scheme=u.getScheme();
                // The inspected converter serves its modules, worker, OCR and fonts
                // locally. Do not grant unrelated remote sources access to this page.
                if(("https".equalsIgnoreCase(scheme)||"http".equalsIgnoreCase(scheme))&&!isConverter(u))
                    return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),null);
                return null;
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap favicon) {
                documentGeneration++; reading=false;
                if(!isConverter(Uri.parse(url))) {v.stopLoading();showError("Blocked an unexpected converter redirect.");return;}
                status.setVisibility(View.GONE);retry.setVisibility(View.GONE);progress.setVisibility(View.VISIBLE);
            }
            @Override public void onPageFinished(WebView v,String url) {
                if(isConverter(Uri.parse(url))) {
                    installPresentation();
                    installExportHook();
                    progress.setVisibility(View.GONE);
                }
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e) {
                if(r.isForMainFrame()) showError("Could not load PYQ Converter. Check your connection and retry.");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse e) {
                if(r.isForMainFrame()) showError("Converter unavailable (HTTP "+e.getStatusCode()+"). Please retry.");
            }
        });
        converter.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView v,int value){progress.setProgress(value);}
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(!trusted()) {callback.onReceiveValue(null);return true;}
                if(picker!=null) picker.onReceiveValue(null);
                picker=callback;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String[] raw=params.getAcceptTypes();java.util.ArrayList<String> accepted=new java.util.ArrayList<>();
                if(raw!=null)for(String type:raw)for(String entry:type.split(",")){
                    String t=entry.trim().toLowerCase(Locale.ROOT);
                    if(t.startsWith("."))t=MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1));
                    if(t!=null&&t.contains("/")&&!accepted.contains(t))accepted.add(t);
                }
                intent.setType(accepted.size()==1?accepted.get(0):accepted.isEmpty()?"application/pdf":"*/*");
                if(accepted.size()>1)intent.putExtra(Intent.EXTRA_MIME_TYPES,accepted.toArray(new String[0]));
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try {startActivityForResult(intent,PICK);}
                catch(ActivityNotFoundException e){picker=null;callback.onReceiveValue(null);message("No Android file picker available.");}
                return true;
            }
        });
        converter.setDownloadListener((url,agent,disposition,mime,length) -> {
            if(!trusted())return;
            if(!url.startsWith("blob:")&&!url.startsWith("data:")&&!isConverter(Uri.parse(url))){
                message("Download blocked: untrusted destination.");return;
            }
            String name=URLUtil.guessFileName(url,disposition,mime);
            converter.evaluateJavascript("window.__mlExport && window.__mlExport.capture("+JSONObject.quote(url)+","+JSONObject.quote(name)+")",null);
        });
        getOnBackPressedDispatcher().addCallback(this,new androidx.activity.OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){
                if(!trusted()){finish();return;}
                converter.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true;}return false;})()",value->{if(!"true".equals(value)&&!isFinishing())finish();});
            }
        });
        if(state==null||converter.restoreState(state)==null||!trusted()) converter.loadUrl(URL);
    }
    private boolean trusted(){return !destroyed&&converter!=null&&converter.getUrl()!=null&&isConverter(Uri.parse(converter.getUrl()));}
    // Trusted page script detects export anchors before they revoke temporary blob URLs.
    // Data is pulled with evaluateJavascript in bounded chunks, not a privileged JS bridge.
    private void installPresentation(){
        try(java.io.InputStream in=getAssets().open("native/converter-palette.css")){
            byte[] bytes=new byte[4096];ByteArrayOutputStream buf=new ByteArrayOutputStream();int n;
            while((n=in.read(bytes))!=-1)buf.write(bytes,0,n);
            String js="(()=>{let style=document.getElementById('ml-android-palette');if(!style){style=document.createElement('style');style.id='ml-android-palette';document.head.append(style);}style.textContent="
                +JSONObject.quote(buf.toString("UTF-8"))+";document.documentElement.dataset.theme="+JSONObject.quote(dark?"dark":"light")+";})()";
            converter.evaluateJavascript(js,null);
        }catch(Exception ignored){ /* Converter works without presentation enhancement. */ }
    }
    private void installExportHook(){
        try(java.io.InputStream in=getAssets().open("native/converter-export.js")){
            byte[] bytes=new byte[4096];ByteArrayOutputStream buf=new ByteArrayOutputStream();int n;
            while((n=in.read(bytes))!=-1)buf.write(bytes,0,n);
            converter.evaluateJavascript(buf.toString("UTF-8"),null);
        }catch(Exception e){message("Download support could not initialize. Retry the converter.");}
    }
    private final Runnable exportPoll=new Runnable(){
        @Override public void run(){
            if(!running||destroyed)return;
            if(trusted()&&!reading&&pending==null){
                final int generation=documentGeneration;reading=true;
                converter.evaluateJavascript("window.__mlExport ? JSON.stringify(window.__mlExport.info()) : 'null'",raw->{
                    if(destroyed||generation!=documentGeneration)return;
                    try{
                        Object value=new JSONTokener(raw).nextValue();
                        if(!(value instanceof String)||"null".equals(value)){reading=false;return;}
                        JSONObject info=new JSONObject((String)value);
                        if(info.has("error")){message(info.getString("error"));releaseExport();return;}
                        int len=info.getInt("length");
                        if(len<0||len>BASE64_LIMIT||len%4!=0){message("Export exceeds the 15 MB limit.");releaseExport();return;}
                        readChunk(info,new ByteArrayOutputStream(),0,len,generation);
                    }catch(Exception e){reading=false;}
                });
            }
            handler.postDelayed(this,650);
        }
    };
    private void releaseExport(){
        reading=false;
        if(trusted())converter.evaluateJavascript("window.__mlExport && window.__mlExport.clear()",null);
    }
    private void readChunk(JSONObject info,ByteArrayOutputStream buf,int offset,int length,int generation){
        if(!trusted()||generation!=documentGeneration){reading=false;return;}
        if(offset>=length){
            pending=buf.toByteArray();releaseExport();
            String name=info.optString("name","mistakelab-converter-export").replace('/','_').replace('\\','_').replaceAll("\\p{Cntrl}","_");
            if(name.length()>120)name=name.substring(0,120);
            String mime=info.optString("mime","application/octet-stream");
            if(!mime.matches("[A-Za-z0-9.+-]+/[A-Za-z0-9.+-]+"))mime="application/octet-stream";
            try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(mime).putExtra(Intent.EXTRA_TITLE,name),SAVE);}
            catch(ActivityNotFoundException e){pending=null;message("No Android save dialog available.");}
            return;
        }
        int end=Math.min(length,offset+CHUNK);
        converter.evaluateJavascript("window.__mlExport && window.__mlExport.chunk("+offset+","+end+")",raw->{
            if(destroyed||generation!=documentGeneration)return;
            try{
                String encoded=(String)new JSONTokener(raw).nextValue();
                if(encoded.length()!=end-offset)throw new IllegalStateException("Missing data");
                byte[] decoded=android.util.Base64.decode(encoded,android.util.Base64.DEFAULT);
                if(buf.size()+decoded.length>MAX_BYTES)throw new IllegalStateException("File too large");
                buf.write(decoded,0,decoded.length);readChunk(info,buf,end,length,generation);
            }catch(Exception e){releaseExport();message("Could not read the export. Try downloading it again.");}
        });
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==PICK&&picker!=null){
            ValueCallback<Uri[]> cb=picker;picker=null;
            Uri[] uris=null;
            if(result==RESULT_OK&&data!=null&&data.getClipData()!=null){
                android.content.ClipData clip=data.getClipData();
                uris=new Uri[clip.getItemCount()];
                for(int i=0;i<uris.length;i++)uris[i]=clip.getItemAt(i).getUri();
            }else if(result==RESULT_OK&&data!=null&&data.getData()!=null)uris=new Uri[]{data.getData()};
            if(uris!=null)for(Uri u:uris)if(u==null||!"content".equals(u.getScheme())){uris=null;break;}
            cb.onReceiveValue(uris);
        }else if(request==SAVE){
            byte[] bytes=pending;pending=null;
            if(result==RESULT_OK&&data!=null&&data.getData()!=null&&bytes!=null){
                Uri dest=data.getData();android.content.Context context=getApplicationContext();
                new Thread(()->{
                    boolean success=false;
                    try(OutputStream stream=context.getContentResolver().openOutputStream(dest)){
                        if(stream!=null){stream.write(bytes);stream.flush();success=true;}
                    }catch(Exception ignored){}
                    final boolean ok=success;new Handler(Looper.getMainLooper()).post(()->Toast.makeText(context,
                        ok?"Export saved":"Could not save export",Toast.LENGTH_LONG).show());
                },"PYQ-export").start();
            }
        }
    }
    @Override protected void onResume(){super.onResume();running=true;converter.onResume();handler.removeCallbacks(exportPoll);handler.post(exportPoll);}
    @Override protected void onPause(){running=false;handler.removeCallbacks(exportPoll);converter.onPause();super.onPause();}
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);converter.saveState(state);}
    @Override protected void onDestroy(){
        destroyed=true;handler.removeCallbacksAndMessages(null);
        if(picker!=null){picker.onReceiveValue(null);picker=null;}
        pending=null;
        converter.stopLoading();((android.view.ViewGroup)converter.getParent()).removeView(converter);converter.destroy();
        super.onDestroy();
    }
}
