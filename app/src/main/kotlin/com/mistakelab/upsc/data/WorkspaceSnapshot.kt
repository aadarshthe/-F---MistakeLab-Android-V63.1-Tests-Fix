package com.mistakelab.upsc.data

import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

data class StudyDay(val date: String, val minutes: Int)
data class Checkpoint(val key: String, val title: String, val subject: String, val stage: Int, val done: Boolean, val date: String = "")
data class WorkloadDay(val date: String, val minutes: Int, val band: String, val subjects: List<String> = emptyList())
data class CalendarTest(val title: String, val subject: String, val date: String)
data class ScheduledTest(
    val id: String, val title: String, val subject: String, val status: String,
    val label: String, val opens: String, val closes: String, val practice: String,
    val duration: Int, val questions: Int, val allowed: Boolean, val note: String
)
data class WorkspaceSnapshot(
    val date: String, val daysLeft: Int, val dark: Boolean,
    val minutes: Int, val goal: Int, val newCount: Int, val revisions: Int, val overdue: Int,
    val week: List<StudyDay>, val tasks: List<List<Checkpoint>>,
    val workload: List<WorkloadDay>, val quote: String, val quoteSource: String,
    val backlog: List<Checkpoint> = emptyList(), val taskTotals: List<Int> = emptyList(),
    val examTitle: String = "UPSC Prelims 2027", val examDate: String = "23 May 2027",
    val sourceNotes: List<List<String>> = emptyList(),
    val scheduledTests: List<ScheduledTest> = emptyList(), val scheduledTotal: Int = 0,
    val calendarTests: List<CalendarTest> = emptyList(), val studySessions: Int = 0,
    val longestSession: Int = 0, val studyStreak: Int = 0
) {
    companion object {
        // evaluateJavascript returns a JSON-encoded string, not a direct JSON object.
        fun decode(result: String?): WorkspaceSnapshot? = runCatching {
            val raw = JSONTokener(result ?: "null").nextValue() as? String ?: return null
            val root = JSONObject(raw)
            val tasks = root.getJSONArray("tasks")
            require(tasks.length() == 3)
            val date = root.getString("date")
            require(Regex("\\d{4}-\\d{2}-\\d{2}").matches(date))
            val goal = root.getInt("goal")
            require(goal in 1..1440)
            WorkspaceSnapshot(
                date = date, daysLeft = root.getInt("daysLeft").coerceAtLeast(0),
                dark = root.getBoolean("dark"), minutes = root.getInt("minutes").coerceAtLeast(0),
                goal = goal, newCount = root.getInt("newCount").coerceAtLeast(0),
                revisions = root.getInt("revisions").coerceAtLeast(0),
                overdue = root.getInt("overdue").coerceAtLeast(0),
                week = root.getJSONArray("week").objects(7) {
                    StudyDay(getString("date"),getInt("minutes").coerceAtLeast(0))
                },
                tasks = List(3) { index ->
                    tasks.getJSONArray(index).objects(100) {
                        Checkpoint(getString("key"), getString("title"),
                            getString("subject").take(100),getInt("stage"),getBoolean("done"),optString("date"))
                    }
                },
                workload = root.getJSONArray("workload").objects(14) {
                    WorkloadDay(getString("date"),getInt("minutes").coerceAtLeast(0),getString("band"),
                        optJSONArray("subjects")?.let { arr -> (0 until arr.length().coerceAtMost(12)).map { arr.optString(it) } } ?: emptyList())
                },
                quote = root.optString("quote").take(1500),
                quoteSource = root.optString("quoteSource").take(300),
                backlog = (root.optJSONArray("backlog") ?: JSONArray()).objects(100) {
                    Checkpoint(getString("key"),getString("title"),
                        getString("subject").take(100),getInt("stage"),getBoolean("done"),optString("date"))
                },
                examTitle = root.optString("examTitle","UPSC Prelims 2027").take(100),
                examDate = root.optString("examDate","23 May 2027").take(100),
                taskTotals = List(3) { i -> root.optJSONArray("taskTotals")?.optInt(i, tasks.getJSONArray(i).length()) ?: tasks.getJSONArray(i).length() },
                scheduledTests = (root.optJSONArray("scheduledTests") ?: JSONArray()).objects(4) {
                    ScheduledTest(getString("id"),getString("title"),getString("subject").take(100),
                        getString("status"),getString("label"),getString("opens"),getString("closes"),getString("practice"),
                        getInt("duration"),getInt("questions"),getBoolean("allowed"),optString("note"))
                },
                calendarTests = (root.optJSONArray("calendarTests") ?: JSONArray()).objects(4) {
                    CalendarTest(getString("title"),getString("subject"),getString("date"))
                },
                studySessions = root.optInt("studySessions",0).coerceAtLeast(0),
                longestSession = root.optInt("longestSession",0).coerceAtLeast(0),
                studyStreak = root.optInt("studyStreak",0).coerceAtLeast(0),
                scheduledTotal = root.optInt("scheduledTotal",0).coerceAtLeast(0),
                sourceNotes = List(3) { i ->
                    val notes = root.optJSONArray("sourceNotes")?.optJSONArray(i) ?: JSONArray()
                    (0 until notes.length()).map { notes.getString(it) }
                }
            )
        }.getOrNull()
    }
}

private inline fun <T> JSONArray.objects(limit: Int, convert: JSONObject.() -> T): List<T> =
    (0 until length().coerceAtMost(limit)).map { getJSONObject(it).convert() }
