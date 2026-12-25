package io.github.vkardin.koly

import io.github.vkardin.koly.update.isSilentRefusal
import io.github.vkardin.koly.update.refusesSilentInstall
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SilentInstallTest {
    @Test
    fun xiaomiPhonesAreAskedThroughTheInstaller() {
        assertTrue(refusesSilentInstall("Xiaomi", "Redmi", miui = true))
        assertTrue(refusesSilentInstall("Xiaomi", "POCO", miui = true))
        assertFalse("other firmware on the same phone", refusesSilentInstall("Xiaomi", "Redmi", miui = false))
        assertFalse(refusesSilentInstall("Google", "google", miui = false))
        assertFalse(refusesSilentInstall("samsung", "samsung", miui = false))
    }

    @Test
    fun refusalIsNotTheUsersCancel() {
        assertTrue(isSilentRefusal("INSTALL_FAILED_ABORTED: Permission denied"))
        assertFalse(isSilentRefusal("INSTALL_FAILED_ABORTED: User rejected permissions"))
        assertFalse(isSilentRefusal(null))
    }
}
