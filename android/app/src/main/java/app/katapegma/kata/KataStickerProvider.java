package app.katapegma.kata;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.UriMatcher;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.text.TextUtils;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * ContentProvider que o WhatsApp consulta para ler os pacotes de figurinhas.
 * Baseado na interface do app de exemplo oficial (github.com/WhatsApp/stickers, Android),
 * mas dirigido a dados: cada pacote é uma pasta em files/kata/packs/<identifier>/ com
 * pack.json (formato do contents.json oficial, um pacote), tray.png e os .webp.
 * O JavaScript (Filesystem do Capacitor) escreve essa pasta antes de pedir ao WhatsApp para adicionar.
 */
public class KataStickerProvider extends ContentProvider {
    // Nomes das colunas exigidos pelo WhatsApp. NÃO ALTERAR.
    static final String ID = "sticker_pack_identifier";
    static final String NAME = "sticker_pack_name";
    static final String PUBLISHER = "sticker_pack_publisher";
    static final String ICON = "sticker_pack_icon";
    static final String ANDROID_LINK = "android_play_store_link";
    static final String IOS_LINK = "ios_app_download_link";
    static final String EMAIL = "sticker_pack_publisher_email";
    static final String WEBSITE = "sticker_pack_publisher_website";
    static final String PRIVACY = "sticker_pack_privacy_policy_website";
    static final String LICENSE = "sticker_pack_license_agreement_website";
    static final String VERSION = "image_data_version";
    static final String AVOID_CACHE = "whatsapp_will_not_cache_stickers";
    static final String ANIMATED = "animated_sticker_pack";
    static final String FILE_NAME = "sticker_file_name";
    static final String FILE_EMOJI = "sticker_emoji";
    static final String FILE_A11Y = "sticker_accessibility_text";

    // Segmentos de URI exigidos pelo WhatsApp. NÃO ALTERAR.
    static final String METADATA = "metadata";
    static final String STICKERS = "stickers";
    static final String STICKERS_ASSET = "stickers_asset";

    private static final int CODE_METADATA = 1, CODE_PACK = 2, CODE_STICKERS = 3, CODE_ASSET = 4;
    private static final String[] META_COLS = {ID, NAME, PUBLISHER, ICON, ANDROID_LINK, IOS_LINK, EMAIL, WEBSITE,
            PRIVACY, LICENSE, VERSION, AVOID_CACHE, ANIMATED};
    private static final Pattern SAFE = Pattern.compile("[A-Za-z0-9_.-]+");

    private final UriMatcher matcher = new UriMatcher(UriMatcher.NO_MATCH);
    private String authority;
    private File root;

    /** Identificadores e nomes de arquivo: só caracteres seguros e nunca ".." (evita sair da pasta). */
    static boolean isSafe(String s) {
        return s != null && SAFE.matcher(s).matches() && !s.contains("..");
    }

    @Override
    public boolean onCreate() {
        authority = getContext().getPackageName() + ".stickercontentprovider";
        root = new File(getContext().getFilesDir(), "kata/packs");
        matcher.addURI(authority, METADATA, CODE_METADATA);
        matcher.addURI(authority, METADATA + "/*", CODE_PACK);
        matcher.addURI(authority, STICKERS + "/*", CODE_STICKERS);
        matcher.addURI(authority, STICKERS_ASSET + "/*/*", CODE_ASSET);
        return true;
    }

    private JSONObject readPack(String id) {
        if (!isSafe(id)) return null;
        File f = new File(new File(root, id), "pack.json");
        if (!f.isFile()) return null;
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new JSONObject(out.toString("UTF-8"));
        } catch (IOException | JSONException e) {
            return null;
        }
    }

    private void addMeta(MatrixCursor c, JSONObject p) {
        c.addRow(new Object[]{
                p.optString("identifier"), p.optString("name"), p.optString("publisher"), p.optString("tray_image_file"),
                "", "", p.optString("publisher_email"), p.optString("publisher_website"),
                p.optString("privacy_policy_website"), p.optString("license_agreement_website"),
                p.optString("image_data_version", "1"), p.optBoolean("avoid_cache", false) ? 1 : 0,
                p.optBoolean("animated_sticker_pack", false) ? 1 : 0});
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        switch (matcher.match(uri)) {
            case CODE_METADATA: {
                MatrixCursor c = new MatrixCursor(META_COLS);
                File[] dirs = root.listFiles();
                if (dirs != null) {
                    for (File d : dirs) {
                        JSONObject p = readPack(d.getName());
                        if (p != null) addMeta(c, p);
                    }
                }
                return c;
            }
            case CODE_PACK: {
                MatrixCursor c = new MatrixCursor(META_COLS);
                JSONObject p = readPack(uri.getLastPathSegment());
                if (p != null) addMeta(c, p);
                return c;
            }
            case CODE_STICKERS: {
                MatrixCursor c = new MatrixCursor(new String[]{FILE_NAME, FILE_EMOJI, FILE_A11Y});
                JSONObject p = readPack(uri.getLastPathSegment());
                JSONArray list = p == null ? null : p.optJSONArray("stickers");
                for (int i = 0; list != null && i < list.length(); i++) {
                    JSONObject s = list.optJSONObject(i);
                    if (s == null) continue;
                    JSONArray e = s.optJSONArray("emojis");
                    List<String> emojis = new ArrayList<>();
                    for (int j = 0; e != null && j < e.length(); j++) emojis.add(e.optString(j));
                    c.addRow(new Object[]{s.optString("image_file"), TextUtils.join(",", emojis),
                            s.optString("accessibility_text", "")});
                }
                return c;
            }
            default:
                throw new IllegalArgumentException("Unknown URI: " + uri);
        }
    }

    @Override
    public AssetFileDescriptor openAssetFile(Uri uri, String mode) throws FileNotFoundException {
        if (matcher.match(uri) != CODE_ASSET) throw new FileNotFoundException("Unknown URI: " + uri);
        List<String> seg = uri.getPathSegments();
        String id = seg.get(1), name = seg.get(2);
        if (!isSafe(id) || !isSafe(name) || name.equals("pack.json")) throw new FileNotFoundException("Bad path");
        File f = new File(new File(root, id), name);
        if (!f.isFile()) throw new FileNotFoundException(name);
        return new AssetFileDescriptor(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY), 0,
                AssetFileDescriptor.UNKNOWN_LENGTH);
    }

    @Override
    public String getType(Uri uri) {
        switch (matcher.match(uri)) {
            case CODE_METADATA:
                return "vnd.android.cursor.dir/vnd." + authority + "." + METADATA;
            case CODE_PACK:
                return "vnd.android.cursor.item/vnd." + authority + "." + METADATA;
            case CODE_STICKERS:
                return "vnd.android.cursor.dir/vnd." + authority + "." + STICKERS;
            case CODE_ASSET: {
                String n = uri.getLastPathSegment();
                return n != null && n.endsWith(".png") ? "image/png" : "image/webp";
            }
            default:
                throw new IllegalArgumentException("Unknown URI: " + uri);
        }
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("Not supported");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("Not supported");
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("Not supported");
    }
}
