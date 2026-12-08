package clubhub.service;

import clubhub.model.Attendance;
import clubhub.model.Club;
import clubhub.model.Event;
import clubhub.model.Member;
import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import java.io.IOException;
import java.time.LocalDate;

/**
 * Formats and exports ClubHub administrative reports to plain text files
 * inside the {@code reports/} directory.
 */
public class ReportService {

    private static String repeat(char ch, int count) {
        StringBuilder sb = new StringBuilder(count);
        for (int i = 0; i < count; i++) {
            sb.append(ch);
        }
        return sb.toString();
    }

    /** Truncates long strings so fixed-width ASCII table columns never overflow. */
    public static String fit(String value, int maxLen) {
        if (value == null) {
            return "";
        }
        if (value.length() <= maxLen) {
            return value;
        }
        return value.substring(0, maxLen - 1) + "~";
    }

    /** Generates members_report.txt and returns the formatted report text. */
    public String generateMembersReport(DataStore store, FileManager files) throws IOException {
        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String cutoff = todayDate.plusDays(30).toString();
        Member[] members = store.getAllMembers();
        String sep = repeat('=', 94);
        String dash = repeat('-', 94);

        StringBuilder sb = new StringBuilder();
        sb.append(sep).append("\n");
        sb.append("  CLUBHUB MEMBERS DIRECTORY REPORT (").append(today).append(")\n");
        sb.append(sep).append("\n");
        sb.append(String.format("%-6s %-20s %-25s %-6s %-7s %-11s %s\n",
                "ID", "Name", "Email", "Pts", "Tier", "Expiry", "Status"));
        sb.append(dash).append("\n");
        int totalPoints = 0;
        int expiredCount = 0;
        int expiringSoonCount = 0;
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            String status = m.getStatus(today, cutoff);
            if ("EXPIRED".equals(status)) {
                expiredCount++;
            } else if ("EXPIRING SOON".equals(status)) {
                expiringSoonCount++;
            }
            totalPoints += m.getPoints();
            sb.append(String.format("%-6s %-20s %-25s %-6d %-7s %-11s %s\n",
                    fit(m.getId(), 6), fit(m.getName(), 20), fit(m.getEmail(), 25),
                    m.getPoints(), m.getTier(), m.getExpiry(), status));
        }
        sb.append(dash).append("\n");
        sb.append("Total members: ").append(members.length)
                .append(" | Expired: ").append(expiredCount)
                .append(" | Expiring soon: ").append(expiringSoonCount)
                .append(" | Combined loyalty points: ").append(totalPoints).append("\n");

        files.writeReport("members_report.txt", sb.toString());
        return sb.toString();
    }

    /** Generates attendance_report.txt and returns the formatted report text. */
    public String generateAttendanceReport(DataStore store, FileManager files) throws IOException {
        String today = FileManager.today();
        Attendance[] records = store.getAllAttendance();
        String sep = repeat('=', 76);
        String dash = repeat('-', 76);

        StringBuilder sb = new StringBuilder();
        sb.append(sep).append("\n");
        sb.append("  CLUBHUB EVENT ATTENDANCE REPORT (").append(today).append(")\n");
        sb.append(sep).append("\n");
        sb.append(String.format("%-12s %-7s %-20s %-6s %s\n",
                "Check-in", "Member", "Member Name", "Event", "Event Title"));
        sb.append(dash).append("\n");
        if (records.length == 0) {
            sb.append("No verified attendance records found.\n");
        } else {
            for (int i = 0; i < records.length; i++) {
                Attendance a = records[i];
                Member m = store.findMember(a.getMemberId());
                Event e = store.findEvent(a.getEventId());
                sb.append(String.format("%-12s %-7s %-20s %-6s %s\n",
                        fit(a.getDate(), 12),
                        fit(a.getMemberId(), 7),
                        fit(m == null ? "(deleted)" : m.getName(), 20),
                        fit(a.getEventId(), 6),
                        fit(e == null ? "(deleted)" : e.getName(), 27)));
            }
        }
        sb.append(dash).append("\n");
        sb.append("Total verified check-ins: ").append(records.length).append("\n");

        files.writeReport("attendance_report.txt", sb.toString());
        return sb.toString();
    }

    /** Generates expiring_report.txt (memberships expired or expiring within 30 days). */
    public String generateExpiringReport(DataStore store, FileManager files) throws IOException {
        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String cutoff = todayDate.plusDays(30).toString();
        Member[] members = store.getAllMembers();
        String sep = repeat('=', 80);
        String dash = repeat('-', 80);

        StringBuilder sb = new StringBuilder();
        sb.append(sep).append("\n");
        sb.append("  CLUBHUB EXPIRING MEMBERSHIPS REPORT (")
                .append(today).append(" to ").append(cutoff).append(")\n");
        sb.append(sep).append("\n");
        sb.append(String.format("%-6s %-20s %-25s %-12s %s\n",
                "ID", "Name", "Email", "Expiry", "Status"));
        sb.append(dash).append("\n");

        int flagged = 0;
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            if (m.getExpiry().compareTo(cutoff) <= 0) {
                String status = m.getStatus(today, cutoff);
                sb.append(String.format("%-6s %-20s %-25s %-12s %s\n",
                        fit(m.getId(), 6), fit(m.getName(), 20),
                        fit(m.getEmail(), 25), m.getExpiry(), status));
                flagged++;
            }
        }
        if (flagged == 0) {
            sb.append("No memberships are expired or expiring within 30 days.\n");
        }
        sb.append(dash).append("\n");
        sb.append("Total flagged memberships: ").append(flagged).append("\n");

        files.writeReport("expiring_report.txt", sb.toString());
        return sb.toString();
    }

    /** Generates clubs_summary_report.txt summarizing utilisation across all clubs. */
    public String generateClubsSummaryReport(DataStore store, FileManager files) throws IOException {
        String today = FileManager.today();
        Club[] clubs = store.getAllClubs();
        String sep = repeat('=', 74);
        String dash = repeat('-', 74);

        StringBuilder sb = new StringBuilder();
        sb.append(sep).append("\n");
        sb.append("  CLUBHUB CAMPUS CLUBS UTILISATION REPORT (").append(today).append(")\n");
        sb.append(sep).append("\n");
        sb.append(String.format("%-4s %-29s %-15s %-11s %s\n",
                "ID", "Club Name", "Category", "Seats", "Fill %"));
        sb.append(dash).append("\n");
        int totalEnrolled = 0;
        int totalCapacity = 0;
        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            totalEnrolled += c.getMemberCount();
            totalCapacity += c.getCapacity();
            int pct = c.getCapacity() == 0 ? 0 : Math.round((c.getMemberCount() * 100.0f) / c.getCapacity());
            sb.append(String.format("%-4s %-29s %-15s %3d / %-5d %3d%%\n",
                    fit(c.getId(), 4), fit(c.getName(), 29), fit(c.getCategory(), 15),
                    c.getMemberCount(), c.getCapacity(), pct));
        }
        sb.append(dash).append("\n");
        int overallPct = totalCapacity == 0 ? 0 : Math.round((totalEnrolled * 100.0f) / totalCapacity);
        sb.append("Total clubs: ").append(clubs.length)
                .append(" | Seats filled: ").append(totalEnrolled)
                .append(" / ").append(totalCapacity)
                .append(" (").append(overallPct).append("%)\n");

        files.writeReport("clubs_summary_report.txt", sb.toString());
        return sb.toString();
    }
}
