package io.github.vkardin.koly

import io.github.vkardin.koly.update.isSilentRefusal
import io.github.vkardin.koly.update.refusesSilentInstall
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SilentInstallTest {
    @Test
    fun xiaomiPhonesAreAskedThroughTheInstaller() {
        assertTrue(refusesSilentInstall("Xiaomi", "Redmi"))
        assertTrue(refusesSilentInstall("Xiaomi", "POCO"))
        assertFalse(refusesSilentInstall("Google", "google"))
        assertFalse(refusesSilentInstall("samsung", "samsung"))
    }

    @Test
    fun refusalIsNotTheUsersCancel() {
        assertTrue(isSilentRefusal("INSTALL_FAILED_ABORTED: Permission denied"))
        assertFalse(isSilentRefusal("INSTALL_FAILED_ABORTED: User rejected permissions"))
        assertFalse(isSilentRefusal(null))
    }
}
