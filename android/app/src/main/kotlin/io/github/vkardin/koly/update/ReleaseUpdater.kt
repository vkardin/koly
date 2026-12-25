package io.github.vkardin.koly.update

import android.app.ActivityManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import androidx.core.content.FileProvider
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.vkardin.koly.core.data.AppInfo
import io.github.vkardin.koly.core.data.AppUpdater
import io.github.vkardin.koly.core.data.UpdateState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import javax.inject.Inject
import javax.inject.Singleton

/** The update feed: `latest.json` of the `android-latest` release. */
@Serializable
internal data class LatestRelease(
    val version: String,
    val versionCode: Int,
    val apk: String,
    val sha256: String,
    val size: Long,
    val minSdk: Int = 26,
)

private const val FEED = "https://github.com/vkardin/koly/releases/download/android-latest/latest.json"
private const val RELEASES = "https://github.com/vkardin/koly/releases/download/"
private const val CHECK_EVERY_MS = 6 * 60 * 60 * 1000L
private val STORES = setOf("com.android.vending", "com.google.android.feedback")
private val json = Json { ignoreUnknownKeys = true }

/** How long the app trusts a new version to install itself before it offers it when opened. */
private const val PATIENCE_MS = 2 * 24 * 60 * 60 * 1000L

/**
 * MIUI and HyperOS abort a session that asks to install without the user ("INSTALL_FAILED_ABORTED:
 * Permission denied"), although Android itself allows an app to update itself so. There a
 * notification offers the new version and the installer's own window is asked for.
 * Other firmware on the same phones updates like any Android.
 */
internal fun refusesSilentInstall(manufacturer: String, brand: String, miui: Boolean): Boolean =
    miui && listOf(manufacturer, brand).any { it.lowercase() in setOf("xiaomi", "redmi", "poco") }

/** Asks the firmware itself; when it does not answer, the phone counts as MIUI. */
@Suppress("PrivateApi")
private fun isMiui(): Boolean = runCatching {
    val get = Class.forName("android.os.SystemProperties").getMethod("get", String::class.java)
    listOf("ro.miui.ui.version.name", "ro.mi.os.version.name").any { (get.invoke(null, it) as String).isNotEmpty() }
}.getOrDefault(true)

/** The same refusal by its message, for firmware the names above do not give away. */
internal fun isSilentRefusal(message: String?): Boolean =
    message != null && "INSTALL_FAILED_ABORTED" in message && "Permission denied" in message

/**
 * Updates an app installed from the project's GitHub releases.
 *
 * The APK is downloaded only from this project's releases, checked against the SHA-256 in the
 * feed, and installed with the system installer, which also checks that it is signed with
 * the same key as the installed app. Installing always closes the running app, so the automatic update
 * runs only while the app is not on screen; after an update started by hand a notification leads back.
 */
@Singleton
class ReleaseUpdater @Inject constructor(
    @param:ApplicationContext private val context: Context,
    private val client: OkHttpClient,
    private val appInfo: AppInfo,
) : AppUpdater {
    private val prefs = context.getSharedPreferences("app_update", Context.MODE_PRIVATE)
    private val _state = MutableStateFlow<UpdateState>(UpdateState.Idle)
    override val state: StateFlow<UpdateState> = _state.asStateFlow()
    private var latest: LatestRelease? = null
    private val _auto = MutableStateFlow(prefs.getBoolean("auto", true))
    override val auto: StateFlow<Boolean> = _auto.asStateFlow()

    private val miui by lazy { isMiui() }

    /** What this phone allows: silently, through the installer's window, or only by opening the file. */
    private val silent: Boolean
        get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            !refusesSilentInstall(Build.MANUFACTURER, Build.BRAND, miui) && !prefs.getBoolean("silent_refused", false)

    override fun setAuto(enabled: Boolean) {
        prefs.edit().putBoolean("auto", enabled).apply()
        _auto.value = enabled
    }

    /** An app may update itself without a question wherever it came from; a refusal is remembered for the version. */
    private fun canInstallItself(version: String): Boolean =
        _auto.value && silent && supported && prefs.getString("auto_failed", null) != version

    override fun installsItself(version: String): Boolean =
        canInstallItself(version) && System.currentTimeMillis() - prefs.getLong("seen_at", 0) < PATIENCE_MS

    private fun onScreen(): Boolean {
        val info = ActivityManager.RunningAppProcessInfo()
        ActivityManager.getMyMemoryState(info)
        return info.importance <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
    }

    override suspend fun autoInstall() {
        if (!supported || !_auto.value || onScreen()) return
        look(byHand = false)
        val release = latest ?: return
        if (_state.value !is UpdateState.Available) return
        if (!canInstallItself(release.version)) return tell(release)
        try {
            val apk = download(release)
            if (onScreen()) {
                _state.value = UpdateState.Available(release.version, release.size)
                return
            }
            _state.value = UpdateState.Installing(release.version)
            withContext(Dispatchers.IO) { commit(apk, background = true) }
        } catch (_: Exception) {
            // No connection or no space: the next run tries again, nobody has to know.
            _state.value = UpdateState.Available(release.version, release.size)
        }
    }

    /** The background install needs a confirmation after all: drop it, the app offers this version when opened. */
    internal fun onConfirmationNeeded(sessionId: Int): Boolean {
        if (sessionId != prefs.getInt("auto_session", -1)) return false
        runCatching { context.packageManager.packageInstaller.abandonSession(sessionId) }
        autoFailed()
        return true
    }

    private fun autoFailed() {
        val release = latest
        prefs.edit().remove("auto_session").putString("auto_failed", release?.version).apply()
        _state.value = release?.let { UpdateState.Available(it.version, it.size) } ?: UpdateState.Idle
        release?.let(::tell)
    }

    /** This phone wants a confirmation: a notification, once per version, leads to the offer in the app. */
    private fun tell(release: LatestRelease) {
        if (prefs.getString("told", null) == release.version || isPostponed(release.version)) return
        if (UpdateNotice.offer(context, release.version)) prefs.edit().putString("told", release.version).apply()
    }

    /** Right after an update: true once if the user started it and so was thrown out of the app. */
    internal fun takeReopen(): Boolean {
        val at = prefs.getLong("by_hand_at", 0)
        prefs.edit().remove("by_hand_at").remove("auto_session").remove("auto_failed").apply()
        return System.currentTimeMillis() - at < 10 * 60 * 1000L
    }

    override val supported: Boolean by lazy { installer() !in STORES }

    private fun installer(): String? = try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            context.packageManager.getInstallSourceInfo(context.packageName).installingPackageName
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.getInstallerPackageName(context.packageName)
        }
    } catch (_: Exception) {
        null
    }

    override suspend fun check(force: Boolean) {
        if (!supported || busy()) return
        val now = System.currentTimeMillis()
        if (!force && now - prefs.getLong("checked_at", 0) < CHECK_EVERY_MS) {
            // Recently checked: show what was found then, without the network.
            prefs.getString("feed", null)?.let { cached -> runCatching { offer(json.decodeFromString<LatestRelease>(cached)) } }
            return
        }
        look(byHand = force)
    }

    private fun busy(): Boolean =
        _state.value.let { it is UpdateState.Checking || it is UpdateState.Downloading || it is UpdateState.Installing }

    /** Reads the feed. Only a check made by hand reports a failure. */
    private suspend fun look(byHand: Boolean) {
        if (busy()) return
        _state.value = UpdateState.Checking
        try {
            val body = withContext(Dispatchers.IO) {
                client.newCall(Request.Builder().url(FEED).header("Accept", "application/json").build()).execute().use { r ->
                    if (!r.isSuccessful) throw IOException("HTTP ${r.code}")
                    r.body.string()
                }
            }
            val release = json.decodeFromString<LatestRelease>(body)
            prefs.edit().putLong("checked_at", System.currentTimeMillis()).putString("feed", body).apply()
            offer(release)
        } catch (e: Exception) {
            _state.value = if (byHand) UpdateState.Failed(e.message ?: e.javaClass.simpleName) else UpdateState.Idle
        }
    }

    private fun offer(release: LatestRelease) {
        val valid = release.apk.startsWith(RELEASES) && release.sha256.matches(Regex("[0-9a-f]{64}"))
        if (valid && release.versionCode > appInfo.versionCode && Build.VERSION.SDK_INT >= release.minSdk) {
            latest = release
            if (prefs.getString("seen", null) != release.version) {
                prefs.edit().putString("seen", release.version).putLong("seen_at", System.currentTimeMillis()).apply()
            }
            _state.value = UpdateState.Available(release.version, release.size)
        } else {
            latest = null
            _state.value = UpdateState.UpToDate
        }
    }

    override suspend fun install() {
        val release = latest ?: return
        // Without a question Android needs no permission either; with one, it has to be on first.
        if (!silent && !context.packageManager.canRequestPackageInstalls()) {
            _state.value = UpdateState.NeedsPermission(release.version)
            return
        }
        try {
            val apk = download(release)
            _state.value = UpdateState.Installing(release.version)
            withContext(Dispatchers.IO) { commit(apk, background = false) }
        } catch (e: Exception) {
            _state.value = UpdateState.Failed(e.message ?: e.javaClass.simpleName)
        }
    }

    private suspend fun download(release: LatestRelease): File = withContext(Dispatchers.IO) {
        val dir = File(context.cacheDir, "updates").apply { mkdirs() }
        dir.listFiles()?.filter { it.name != "koly-${release.version}.apk" }?.forEach { it.delete() }
        val file = File(dir, "koly-${release.version}.apk")
        if (file.exists() && sha256(file) == release.sha256) return@withContext file
        _state.value = UpdateState.Downloading(release.version, 0f)
        client.newCall(Request.Builder().url(release.apk).build()).execute().use { r ->
            if (!r.isSuccessful) throw IOException("HTTP ${r.code}")
            val total = r.body.contentLength().takeIf { it > 0 } ?: release.size
            val tmp = File(dir, file.name + ".part")
            r.body.byteStream().use { input ->
                tmp.outputStream().use { out ->
                    val buf = ByteArray(64 * 1024)
                    var done = 0L
                    var shown = -1
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        done += n
                        val pct = (done * 100 / total.coerceAtLeast(1)).toInt()
                        if (pct != shown) {
                            shown = pct
                            _state.value = UpdateState.Downloading(release.version, (done.toFloat() / total).coerceIn(0f, 1f))
                        }
                    }
                }
            }
            if (sha256(tmp) != release.sha256) {
                tmp.delete()
                throw IOException("checksum mismatch")
            }
            tmp.renameTo(file)
        }
        file
    }

    private fun commit(apk: File, background: Boolean) {
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                setRequireUserAction(
                    if (silent) PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED else PackageInstaller.SessionParams.USER_ACTION_REQUIRED,
                )
            }
        }
        val id = installer.createSession(params)
        // Written down before the commit: the install ends this process.
        prefs.edit().apply {
            if (background) putInt("auto_session", id) else remove("auto_session").putLong("by_hand_at", System.currentTimeMillis())
        }.commit()
        installer.openSession(id).use { session ->
            session.openWrite("koly.apk", 0, apk.length()).use { out ->
                apk.inputStream().use { it.copyTo(out) }
                session.fsync(out)
            }
            val intent = Intent(context, InstallReceiver::class.java)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0)
            session.commit(PendingIntent.getBroadcast(context, id, intent, flags).intentSender)
        }
    }

    /** Called by [InstallReceiver] when the system installer reports back. */
    internal fun onInstallResult(sessionId: Int, success: Boolean, message: String?) {
        val refused = !success && isSilentRefusal(message)
        val wasSilent = silent
        if (refused) prefs.edit().putBoolean("silent_refused", true).apply()
        if (!success && sessionId == prefs.getInt("auto_session", -1)) return autoFailed()
        if (refused && retry(wasSilent)) return
        _state.value = if (success) UpdateState.UpToDate else UpdateState.Failed(message ?: "install failed")
    }

    /** The phone refused our session: ask once more with the installer's window, then hand the file to the system. */
    private fun retry(wasSilent: Boolean): Boolean {
        val release = latest ?: return false
        val apk = File(File(context.cacheDir, "updates"), "koly-${release.version}.apk")
        if (!apk.exists()) return false
        return runCatching {
            if (wasSilent) {
                commit(apk, background = false)
            } else {
                val uri = FileProvider.getUriForFile(context, context.packageName + ".updates", apk)
                context.startActivity(
                    Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION),
                )
                // The system's window takes over from here; closing it leaves the offer in place.
                _state.value = UpdateState.Available(release.version, release.size)
            }
        }.isSuccess
    }

    override fun postpone(version: String) {
        prefs.edit().putString("postponed", version).putLong("postponed_at", System.currentTimeMillis()).apply()
    }

    override fun isPostponed(version: String): Boolean =
        prefs.getString("postponed", null) == version &&
            System.currentTimeMillis() - prefs.getLong("postponed_at", 0) < 3 * 24 * 60 * 60 * 1000L

    private fun sha256(file: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { "%02x".format(it) }
    }
}
