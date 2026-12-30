package com.mistakelab.upsc

// One persistent workspace WebView for every tab. The previous Compose overlay
// duplicated Home/Plan and replaced the navigation whenever eligibility changed.
class MainActivity : LegacyWorkspaceActivity() {
    override fun onResume() {
        super.onResume()
        web.evaluateJavascript("window.mlSyncTests && window.mlSyncTests()", null)
        web.evaluateJavascript("window.mlRefreshTestReminders && window.mlRefreshTestReminders()", null)
    }
}
