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

    /** Generates members_report.txt and returns the formatted report text. */
    public String generateMembersReport(DataStore store, FileManager files) throws IOException {
        String today = FileManager.today();
        Member[] members = store.getAllMembers();
        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("  CLUBHUB MEMBERS DIRECTORY REPORT  (").append(today).append(")\n");
        sb.append("====================================================================\n");
        sb.append(String.format("%-6s %-22s %-26s %-7s %-8s %-12s %s%n",
                "ID", "Name", "Email", "Points", "Tier", "Expiry", "Status"));
        sb.append("--------------------------------------------------------------------\n");
        int totalPoints = 0;
        int expiredCount = 0;
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            boolean expired = m.isExpired(today);
            if (expired) {
                expiredCount++;
            }
            totalPoints += m.getPoints();
            sb.append(String.format("%-6s %-22s %-26s %-7d %-8s %-12s %s%n",
                    m.getId(), m.getName(), m.getEmail(), m.getPoints(),
                    m.getTier(), m.getExpiry(), expired ? "EXPIRED" : "ACTIVE"));
        }
        sb.append("--------------------------------------------------------------------\n");
        sb.append("Total members: ").append(members.length)
                .append(" | Expired: ").append(expiredCount)
                .append(" | Combined loyalty points: ").append(totalPoints).append("\n");

        files.writeReport("members_report.txt", sb.toString());
        return sb.toString();
    }

    /** Generates attendance_report.txt and returns the formatted report text. */
    public String generateAttendanceReport(DataStore store, FileManager files) throws IOException {
        String today = FileManager.today();
        Attendance[] records = store.getAllAttendance();
        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("  CLUBHUB EVENT ATTENDANCE REPORT  (").append(today).append(")\n");
        sb.append("====================================================================\n");
        sb.append(String.format("%-12s %-8s %-20s %-6s %s%n",
                "Check-in", "Member", "Member Name", "Event", "Event Title"));
        sb.append("--------------------------------------------------------------------\n");
        if (records.length == 0) {
            sb.append("No verified attendance records found.\n");
        } else {
            for (int i = 0; i < records.length; i++) {
                Attendance a = records[i];
                Member m = store.findMember(a.getMemberId());
                Event e = store.findEvent(a.getEventId());
                sb.append(String.format("%-12s %-8s %-20s %-6s %s%n",
                        a.getDate(),
                        a.getMemberId(),
                        m == null ? "(deleted)" : m.getName(),
                        a.getEventId(),
                        e == null ? "(deleted)" : e.getName()));
            }
        }
        sb.append("--------------------------------------------------------------------\n");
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

        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("  CLUBHUB EXPIRING MEMBERSHIPS REPORT (Next 30 Days: ")
                .append(today).append(" to ").append(cutoff).append(")\n");
        sb.append("====================================================================\n");
        sb.append(String.format("%-6s %-22s %-26s %-12s %s%n",
                "ID", "Name", "Email", "Expiry", "Status"));
        sb.append("--------------------------------------------------------------------\n");

        int flagged = 0;
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            if (m.getExpiry().compareTo(cutoff) <= 0) {
                String status = m.isExpired(today) ? "EXPIRED" : "EXPIRING SOON";
                sb.append(String.format("%-6s %-22s %-26s %-12s %s%n",
                        m.getId(), m.getName(), m.getEmail(), m.getExpiry(), status));
                flagged++;
            }
        }
        if (flagged == 0) {
            sb.append("No memberships are expired or expiring within 30 days.\n");
        }
        sb.append("--------------------------------------------------------------------\n");
        sb.append("Total flagged memberships: ").append(flagged).append("\n");

        files.writeReport("expiring_report.txt", sb.toString());
        return sb.toString();
    }

    /** Generates clubs_summary_report.txt summarizing utilisation across all clubs. */
    public String generateClubsSummaryReport(DataStore store, FileManager files) throws IOException {
        String today = FileManager.today();
        Club[] clubs = store.getAllClubs();
        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("  CLUBHUB CAMPUS CLUBS UTILISATION REPORT  (").append(today).append(")\n");
        sb.append("====================================================================\n");
        sb.append(String.format("%-4s %-30s %-15s %-11s %s%n",
                "ID", "Club Name", "Category", "Enrolled", "Fill %"));
        sb.append("--------------------------------------------------------------------\n");
        int totalEnrolled = 0;
        int totalCapacity = 0;
        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            totalEnrolled += c.getMemberCount();
            totalCapacity += c.getCapacity();
            int pct = c.getCapacity() == 0 ? 0 : (c.getMemberCount() * 100) / c.getCapacity();
            sb.append(String.format("%-4s %-30s %-15s %3d / %-5d %3d%%%n",
                    c.getId(), c.getName(), c.getCategory(),
                    c.getMemberCount(), c.getCapacity(), pct));
        }
        sb.append("--------------------------------------------------------------------\n");
        int overallPct = totalCapacity == 0 ? 0 : (totalEnrolled * 100) / totalCapacity;
        sb.append("Total clubs: ").append(clubs.length)
                .append(" | Total seats filled: ").append(totalEnrolled)
                .append(" / ").append(totalCapacity)
                .append(" (").append(overallPct).append("%)\n");

        files.writeReport("clubs_summary_report.txt", sb.toString());
        return sb.toString();
    }
}
