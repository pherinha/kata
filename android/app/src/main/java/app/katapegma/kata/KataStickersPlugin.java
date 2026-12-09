package app.katapegma.kata;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

/** Ponte entre o JavaScript e o WhatsApp: detecta o app, confere os arquivos e pede para adicionar o pacote. */
@CapacitorPlugin(name = "KataStickers")
public class KataStickersPlugin extends Plugin {
    private static final String CONSUMER = "com.whatsapp";
    private static final String BUSINESS = "com.whatsapp.w4b";
    private static final String ACTION_ENABLE = "com.whatsapp.intent.action.ENABLE_STICKER_PACK";

    private boolean installed(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private String authority() {
        return getContext().getPackageName() + ".stickercontentprovider";
    }

    /** O WhatsApp expõe um provider que diz se este app já adicionou o pacote. */
    private boolean whitelisted(String pkg, String id) {
        Cursor c = null;
        try {
            Uri uri = new Uri.Builder().scheme("content").authority(pkg + ".provider.sticker_whitelist_check")
                    .appendPath("is_whitelisted").appendQueryParameter("authority", authority())
                    .appendQueryParameter("identifier", id).build();
            c = getContext().getContentResolver().query(uri, null, null, null, null);
            if (c != null && c.moveToFirst()) {
                int i = c.getColumnIndex("result");
                return i >= 0 && c.getInt(i) == 1;
            }
        } catch (Exception ignored) {
            // provider ausente ou sem permissão: trata como "não adicionado"
        } finally {
            if (c != null) c.close();
        }
        return false;
    }

    @PluginMethod
    public void isWhatsAppInstalled(PluginCall call) {
        JSObject r = new JSObject();
        r.put("consumer", installed(CONSUMER));
        r.put("business", installed(BUSINESS));
        call.resolve(r);
    }

    @PluginMethod
    public void packFilesExist(PluginCall call) {
        String id = call.getString("identifier");
        JSObject r = new JSObject();
        r.put("value", KataStickerProvider.isSafe(id)
                && new File(getContext().getFilesDir(), "kata/packs/" + id + "/pack.json").isFile());
        call.resolve(r);
    }

    @PluginMethod
    public void isPackAdded(PluginCall call) {
        String id = call.getString("identifier");
        JSObject r = new JSObject();
        r.put("value", KataStickerProvider.isSafe(id) && (whitelisted(CONSUMER, id) || whitelisted(BUSINESS, id)));
        call.resolve(r);
    }

    @PluginMethod
    public void addPack(PluginCall call) {
        String id = call.getString("identifier");
        if (!KataStickerProvider.isSafe(id)) {
            call.reject("BAD_IDENTIFIER");
            return;
        }
        Intent intent = new Intent();
        intent.setAction(ACTION_ENABLE);
        intent.putExtra("sticker_pack_id", id);
        intent.putExtra("sticker_pack_authority", authority());
        intent.putExtra("sticker_pack_name", call.getString("name", ""));
        try {
            startActivityForResult(call, intent, "addResult");
        } catch (Exception e) {
            call.reject("WHATSAPP_NOT_AVAILABLE");
        }
    }

    @ActivityCallback
    private void addResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject r = new JSObject();
        r.put("added", result.getResultCode() == Activity.RESULT_OK);
        call.resolve(r);
    }
}
