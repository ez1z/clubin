package clubhub.ui;

import clubhub.ai.AIHelper;
import clubhub.exception.AIServiceException;
import clubhub.exception.BusinessRuleException;
import clubhub.model.Admin;
import clubhub.model.Club;
import clubhub.model.Event;
import clubhub.model.Member;
import clubhub.service.ClubService;
import clubhub.service.ReportService;
import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import java.io.IOException;
import java.time.LocalDate;
import java.util.Scanner;

/**
 * Interactive console operations desk for Admin users.
 * Delegates business rules to {@link ClubService} and file exports to
 * {@link ReportService}, keeping menu flows concise and maintainable.
 */
public class AdminMenu {
    private final Admin admin;
    private final DataStore store;
    private final FileManager files;
    private final ClubService service = new ClubService();
    private final ReportService reportService = new ReportService();

    public AdminMenu(Admin admin, DataStore store, FileManager files) {
        this.admin = admin;
        this.store = store;
        this.files = files;
    }

    /** Runs the admin menu loop until Logout. */
    public void run(Scanner in) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("====================================================");
            System.out.println("  ADMIN OPERATIONS DESK  |  " + admin.getUsername());
            System.out.println("====================================================");
            System.out.println("  1. Operations dashboard");
            System.out.println("  2. Manage members");
            System.out.println("  3. Manage clubs");
            System.out.println("  4. Manage events");
            System.out.println("  5. Event check-in (award loyalty points)");
            System.out.println("  6. Generate & export text reports");
            System.out.println("  7. AI Engagement Insights");
            System.out.println("  0. Logout");
            System.out.println("----------------------------------------------------");

            int choice = InputReader.readInt(in, "Choose an option: ");
            switch (choice) {
                case 0:
                    running = false;
                    break;
                case 1:
                    showDashboard();
                    break;
                case 2:
                    manageMembersMenu(in);
                    break;
                case 3:
                    manageClubsMenu(in);
                    break;
                case 4:
                    manageEventsMenu(in);
                    break;
                case 5:
                    eventCheckIn(in);
                    break;
                case 6:
                    reportsMenu(in);
                    break;
                case 7:
                    askAiEngagementInsights();
                    break;
                default:
                    System.out.println("  Invalid option. Please choose 0-7.");
                    break;
            }
        }
    }

    private void showDashboard() {
        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String cutoff = todayDate.plusDays(30).toString();
        Member[] members = store.getAllMembers();

        int expired = 0;
        int expiringSoon = 0;
        int totalPoints = 0;
        for (int i = 0; i < members.length; i++) {
            totalPoints += members[i].getPoints();
            if (members[i].isExpired(today)) {
                expired++;
            } else if (members[i].getExpiry().compareTo(cutoff) <= 0) {
                expiringSoon++;
            }
        }

        System.out.println();
        System.out.println("=== Operations Dashboard (" + today + ") ===");
        System.out.println("  Members        : " + store.getMemberCount()
                + " (" + expired + " expired, " + expiringSoon + " expiring within 30 days)");
        System.out.println("  Clubs          : " + store.getClubCount());
        System.out.println("  Events         : " + store.getEventCount()
                + " (" + store.getUpcomingEvents(today).length + " upcoming)");
        System.out.println("  Memberships    : " + store.getMembershipCount());
        System.out.println("  Registrations  : " + store.getRegistrationCount());
        System.out.println("  Check-ins      : " + store.getAttendanceCount());
        System.out.println("  Loyalty points : " + totalPoints + " across all members");
    }

    // ---------- Members CRUD ----------

    private void manageMembersMenu(Scanner in) {
        boolean back = false;
        while (!back) {
            System.out.println();
            System.out.println("--- Manage Members ---");
            System.out.println("  1. List all members");
            System.out.println("  2. Search members");
            System.out.println("  3. Add new member");
            System.out.println("  4. Edit member");
            System.out.println("  5. Renew membership (+1 year)");
            System.out.println("  6. Delete member (cascading)");
            System.out.println("  0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            switch (choice) {
                case 0:
                    back = true;
                    break;
                case 1:
                    printMembersTable(store.getAllMembers());
                    break;
                case 2:
                    String q = InputReader.readText(in, "Search name, email, or ID: ");
                    printMembersTable(store.searchMembers(q));
                    break;
                case 3:
                    addMemberFlow(in);
                    break;
                case 4:
                    editMemberFlow(in);
                    break;
                case 5:
                    renewMemberFlow(in);
                    break;
                case 6:
                    deleteMemberFlow(in);
                    break;
                default:
                    System.out.println("  Invalid option.");
                    break;
            }
        }
    }

    private void printMembersTable(Member[] list) {
        System.out.println();
        if (list.length == 0) {
            System.out.println("  No matching members found.");
            return;
        }
        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String cutoff = todayDate.plusDays(30).toString();
        System.out.printf("%-6s %-20s %-26s %-6s %-7s %-11s %s%n",
                "ID", "Name", "Email", "Pts", "Tier", "Expiry", "Status");
        System.out.println("----------------------------------------------------------------------------------------------");
        for (int i = 0; i < list.length; i++) {
            Member m = list[i];
            System.out.printf("%-6s %-20s %-26s %-6d %-7s %-11s %s%n",
                    ReportService.fit(m.getId(), 6), ReportService.fit(m.getName(), 20),
                    ReportService.fit(m.getEmail(), 26), m.getPoints(),
                    m.getTier(), m.getExpiry(), m.getStatus(today, cutoff));
        }
    }

    private void addMemberFlow(Scanner in) {
        System.out.println();
        String name = InputReader.readText(in, "Full name: ");
        String email = InputReader.readEmail(in, "Email: ");
        int points = InputReader.readIntMin(in, "Starting points: ", 0);
        String expiry = InputReader.readDate(in, "Expiry date (yyyy-mm-dd): ");
        String username = "";
        String pin = "";
        if (InputReader.confirm(in, "Create a student login account for this member?")) {
            username = InputReader.readText(in, "Username: ");
            pin = InputReader.readPin(in, "4-digit PIN: ");
        }
        try {
            Member created = service.addMember(store, name, email, points, expiry, username, pin);
            files.saveQuietly(store);
            System.out.println("  Created member " + created.getId() + " (" + created.getName() + ").");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void editMemberFlow(Scanner in) {
        printMembersTable(store.getAllMembers());
        String id = InputReader.readText(in, "Member ID to edit: ");
        Member m = store.findMember(id);
        if (m == null) {
            System.out.println("  Member '" + id + "' not found.");
            return;
        }
        String name = InputReader.readOptionalText(in, "Name", m.getName());
        String email = InputReader.readOptionalEmail(in, "Email", m.getEmail());
        int points = InputReader.readOptionalIntMin(in, "Points", m.getPoints(), 0);
        String expiry = InputReader.readOptionalDate(in, "Expiry", m.getExpiry());
        try {
            service.updateMember(store, m.getId(), name, email, points, expiry);
            files.saveQuietly(store);
            System.out.println("  Updated member " + m.getId() + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void renewMemberFlow(Scanner in) {
        printMembersTable(store.getAllMembers());
        String id = InputReader.readText(in, "Member ID to renew (+1 year): ");
        try {
            String newExpiry = service.renewMember(store, id);
            files.saveQuietly(store);
            System.out.println("  Renewed! New expiry date: " + newExpiry);
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void deleteMemberFlow(Scanner in) {
        printMembersTable(store.getAllMembers());
        String id = InputReader.readText(in, "Member ID to delete: ");
        if (!InputReader.confirm(in, "Delete " + id + " and all related memberships/registrations/attendance?")) {
            return;
        }
        try {
            service.deleteMember(store, id);
            files.saveQuietly(store);
            System.out.println("  Deleted member " + id + " and cascaded related records.");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    // ---------- Clubs CRUD ----------

    private void manageClubsMenu(Scanner in) {
        boolean back = false;
        while (!back) {
            System.out.println();
            System.out.println("--- Manage Clubs ---");
            System.out.println("  1. List all clubs");
            System.out.println("  2. Add new club");
            System.out.println("  3. Edit club");
            System.out.println("  4. Remove a member from a club");
            System.out.println("  5. Delete club (cascading)");
            System.out.println("  0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            switch (choice) {
                case 0:
                    back = true;
                    break;
                case 1:
                    printClubsTable();
                    break;
                case 2:
                    addClubFlow(in);
                    break;
                case 3:
                    editClubFlow(in);
                    break;
                case 4:
                    removeMemberFromClubFlow(in);
                    break;
                case 5:
                    deleteClubFlow(in);
                    break;
                default:
                    System.out.println("  Invalid option.");
                    break;
            }
        }
    }

    private void printClubsTable() {
        Club[] clubs = store.getAllClubs();
        System.out.println();
        if (clubs.length == 0) {
            System.out.println("  No clubs found.");
            return;
        }
        System.out.printf("%-4s %-28s %-15s %s%n", "ID", "Club Name", "Category", "Enrolled");
        System.out.println("------------------------------------------------------------------");
        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            System.out.printf("%-4s %-28s %-15s %d / %d%n",
                    c.getId(), c.getName(), c.getCategory(), c.getMemberCount(), c.getCapacity());
        }
    }

    private void addClubFlow(Scanner in) {
        String name = InputReader.readText(in, "Club name: ");
        String category = InputReader.readText(in, "Category (e.g. Technology, Arts, Sports): ");
        String description = InputReader.readText(in, "Short description: ");
        int capacity = InputReader.readIntMin(in, "Maximum capacity: ", 1);
        try {
            Club created = service.addClub(store, name, category, description, capacity);
            files.saveQuietly(store);
            System.out.println("  Created club " + created.getId() + " - " + created.getName() + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void editClubFlow(Scanner in) {
        printClubsTable();
        String id = InputReader.readText(in, "Club ID to edit: ");
        Club c = store.findClub(id);
        if (c == null) {
            System.out.println("  Club '" + id + "' not found.");
            return;
        }
        String name = InputReader.readOptionalText(in, "Name", c.getName());
        String category = InputReader.readOptionalText(in, "Category", c.getCategory());
        String description = InputReader.readOptionalText(in, "Description", c.getDescription());
        int capacity = InputReader.readOptionalIntMin(in, "Capacity", c.getCapacity(), 1);
        try {
            service.updateClub(store, c.getId(), name, category, description, capacity);
            files.saveQuietly(store);
            System.out.println("  Updated club " + c.getId() + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void removeMemberFromClubFlow(Scanner in) {
        printClubsTable();
        String clubId = InputReader.readText(in, "Club ID: ");
        Club club = store.findClub(clubId);
        if (club == null) {
            System.out.println("  Club '" + clubId + "' not found.");
            return;
        }
        Member[] roster = store.getMembersOfClub(club.getId());
        if (roster.length == 0) {
            System.out.println("  No members currently enrolled in " + club.getName() + ".");
            return;
        }
        for (int i = 0; i < roster.length; i++) {
            System.out.println("  " + roster[i].getId() + " - " + roster[i].getName());
        }
        String memberId = InputReader.readText(in, "Member ID to remove: ");
        try {
            service.leaveClub(store, memberId, club.getId());
            files.saveQuietly(store);
            System.out.println("  Removed " + memberId + " from " + club.getName() + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void deleteClubFlow(Scanner in) {
        printClubsTable();
        String id = InputReader.readText(in, "Club ID to delete: ");
        if (!InputReader.confirm(in, "Delete club " + id + " along with its memberships and hosted events?")) {
            return;
        }
        try {
            service.deleteClub(store, id);
            files.saveQuietly(store);
            System.out.println("  Deleted club " + id + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    // ---------- Events CRUD & Check-in ----------

    private void manageEventsMenu(Scanner in) {
        boolean back = false;
        while (!back) {
            System.out.println();
            System.out.println("--- Manage Events ---");
            System.out.println("  1. List all events");
            System.out.println("  2. Add new event");
            System.out.println("  3. Edit event");
            System.out.println("  4. Delete event");
            System.out.println("  0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            switch (choice) {
                case 0:
                    back = true;
                    break;
                case 1:
                    printEventsTable();
                    break;
                case 2:
                    addEventFlow(in);
                    break;
                case 3:
                    editEventFlow(in);
                    break;
                case 4:
                    deleteEventFlow(in);
                    break;
                default:
                    System.out.println("  Invalid option.");
                    break;
            }
        }
    }

    private void printEventsTable() {
        Event[] events = store.getAllEvents();
        System.out.println();
        if (events.length == 0) {
            System.out.println("  No events found.");
            return;
        }
        System.out.printf("%-5s %-6s %-25s %-12s %-22s %-8s %s%n",
                "ID", "Club", "Event Name", "Date", "Venue", "Pax", "Pts");
        System.out.println("----------------------------------------------------------------------------------------");
        for (int i = 0; i < events.length; i++) {
            Event e = events[i];
            System.out.printf("%-5s %-6s %-25s %-12s %-22s %2d / %-3d +%d%n",
                    e.getId(), e.getClubId(), e.getName(), e.getDate(),
                    e.getLocation(), e.getRegCount(), e.getCapacity(), e.getPointsAwarded());
        }
    }

    private void addEventFlow(Scanner in) {
        printClubsTable();
        String clubId = InputReader.readText(in, "Hosting Club ID: ");
        String name = InputReader.readText(in, "Event title: ");
        String date = InputReader.readDate(in, "Date (yyyy-mm-dd): ");
        String location = InputReader.readText(in, "Location / venue: ");
        int capacity = InputReader.readIntMin(in, "Capacity: ", 1);
        int points = InputReader.readIntMin(in, "Loyalty points awarded: ", 0);
        try {
            Event created = service.addEvent(store, clubId, name, date, location, capacity, points);
            files.saveQuietly(store);
            System.out.println("  Created event " + created.getId() + " - " + created.getName() + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void editEventFlow(Scanner in) {
        printEventsTable();
        String id = InputReader.readText(in, "Event ID to edit: ");
        Event e = store.findEvent(id);
        if (e == null) {
            System.out.println("  Event '" + id + "' not found.");
            return;
        }
        String name = InputReader.readOptionalText(in, "Title", e.getName());
        String date = InputReader.readOptionalDate(in, "Date", e.getDate());
        String location = InputReader.readOptionalText(in, "Venue", e.getLocation());
        int capacity = InputReader.readOptionalIntMin(in, "Capacity", e.getCapacity(), 1);
        int points = InputReader.readOptionalIntMin(in, "Points", e.getPointsAwarded(), 0);
        try {
            service.updateEvent(store, e.getId(), name, date, location, capacity, points);
            files.saveQuietly(store);
            System.out.println("  Updated event " + e.getId() + ".");
        } catch (BusinessRuleException ex) {
            System.out.println("  [Error] " + ex.getMessage());
        }
    }

    private void deleteEventFlow(Scanner in) {
        printEventsTable();
        String id = InputReader.readText(in, "Event ID to delete: ");
        if (!InputReader.confirm(in, "Delete event " + id + " and its registrations/attendance?")) {
            return;
        }
        try {
            service.deleteEvent(store, id);
            files.saveQuietly(store);
            System.out.println("  Deleted event " + id + ".");
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }

    private void eventCheckIn(Scanner in) {
        printEventsTable();
        String eventId = InputReader.readText(in, "Event ID for check-in: ");
        String memberId = InputReader.readText(in, "Member ID (e.g. M001): ");
        try {
            Member updated = service.checkInMember(store, memberId, eventId);
            Event ev = store.findEvent(eventId);
            files.saveQuietly(store);
            System.out.println("  Check-in verified! " + updated.getName()
                    + " earned +" + ev.getPointsAwarded() + " pts -> "
                    + updated.getPoints() + " pts (" + updated.getTier() + " tier).");
        } catch (BusinessRuleException e) {
            System.out.println("  [Check-in blocked] " + e.getMessage());
        }
    }

    // ---------- Reports ----------

    private void reportsMenu(Scanner in) {
        boolean back = false;
        while (!back) {
            System.out.println();
            System.out.println("--- Generate & Export Reports (saved to reports/) ---");
            System.out.println("  1. Members Directory Report (members_report.txt)");
            System.out.println("  2. Event Attendance Report (attendance_report.txt)");
            System.out.println("  3. Expiring Memberships Report (expiring_report.txt)");
            System.out.println("  4. Clubs Utilisation Summary (clubs_summary_report.txt)");
            System.out.println("  0. Back");
            int choice = InputReader.readInt(in, "Choose a report: ");
            if (choice == 0) {
                back = true;
                continue;
            }
            try {
                String output = null;
                if (choice == 1) {
                    output = reportService.generateMembersReport(store, files);
                } else if (choice == 2) {
                    output = reportService.generateAttendanceReport(store, files);
                } else if (choice == 3) {
                    output = reportService.generateExpiringReport(store, files);
                } else if (choice == 4) {
                    output = reportService.generateClubsSummaryReport(store, files);
                } else {
                    System.out.println("  Invalid option. Please choose 0-4.");
                }
                if (output != null) {
                    System.out.println();
                    System.out.println(output);
                    System.out.println("  Saved successfully inside reports/ folder.");
                }
            } catch (IOException e) {
                System.out.println("  [Error] Could not write report: " + e.getMessage());
            }
        }
    }

    // ---------- Admin AI Engagement Insights ----------

    private void askAiEngagementInsights() {
        String prompt = buildAdminAnalyticsPrompt();
        String reply;
        try {
            AIHelper helper = new AIHelper();
            System.out.println("  Generating AI engagement insights...");
            reply = helper.ask(prompt);
        } catch (AIServiceException e) {
            System.out.println();
            System.out.println("  [AI service unavailable: " + e.getMessage() + "]");
            System.out.println("  Showing offline operations summary instead:");
            reply = buildOfflineInsights();
        }
        System.out.println();
        System.out.println("AI Engagement Advisor:");
        System.out.println("  " + reply);
        try {
            files.appendAiLog(admin.getUsername(), "admin-insights", "operations-summary", reply);
        } catch (IOException e) {
            System.out.println("  [Warning] Could not write to data/ai_log.txt: " + e.getMessage());
        }
    }

    private String buildAdminAnalyticsPrompt() {
        String today = FileManager.today();
        String cutoff = LocalDate.now().plusDays(30).toString();
        Member[] members = store.getAllMembers();
        int expired = 0;
        int expiring = 0;
        for (int i = 0; i < members.length; i++) {
            if (members[i].isExpired(today)) {
                expired++;
            } else if (members[i].getExpiry().compareTo(cutoff) <= 0) {
                expiring++;
            }
        }
        Club[] clubs = store.getAllClubs();
        StringBuilder sb = new StringBuilder();
        sb.append("You are an operations advisor for Universiti Malaya student clubs. ")
                .append("Members: ").append(members.length)
                .append(" (").append(expired).append(" expired, ")
                .append(expiring).append(" expiring within 30 days). ")
                .append("Registrations: ").append(store.getRegistrationCount())
                .append(", Verified check-ins: ").append(store.getAttendanceCount()).append(". ")
                .append("Clubs: ");
        for (int i = 0; i < clubs.length; i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(clubs[i].getName()).append(" ")
                    .append(clubs[i].getMemberCount()).append("/").append(clubs[i].getCapacity());
        }
        sb.append(". Give 2 short actionable recommendations to improve student retention and event turnout ")
                .append("in under 75 words using plain ASCII text.");
        return sb.toString();
    }

    private String buildOfflineInsights() {
        String today = FileManager.today();
        String cutoff = LocalDate.now().plusDays(30).toString();
        Member[] members = store.getAllMembers();
        int needRenewal = 0;
        for (int i = 0; i < members.length; i++) {
            if (members[i].getExpiry().compareTo(cutoff) <= 0) {
                needRenewal++;
            }
        }
        Club[] clubs = store.getAllClubs();
        Club lowest = clubs.length > 0 ? clubs[0] : null;
        for (int i = 1; i < clubs.length; i++) {
            if (clubs[i].getMemberCount() < lowest.getMemberCount()) {
                lowest = clubs[i];
            }
        }
        return "Priority 1: Follow up with " + needRenewal
                + " member(s) whose memberships are expired or expiring within 30 days (run Expiring Report). "
                + (lowest == null ? "" : "Priority 2: Promote " + lowest.getName()
                + " (" + lowest.getMemberCount() + "/" + lowest.getCapacity()
                + " seats filled) alongside upcoming campus events to balance participation.");
    }
}
