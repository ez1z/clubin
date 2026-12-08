package clubhub.ui;

import clubhub.ai.AIHelper;
import clubhub.exception.AIServiceException;
import clubhub.exception.BusinessRuleException;
import clubhub.model.Attendance;
import clubhub.model.Club;
import clubhub.model.Event;
import clubhub.model.Member;
import clubhub.model.Student;
import clubhub.service.ClubService;
import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import java.io.IOException;
import java.util.Scanner;

/**
 * Interactive console interface for Student users.
 * Allows browsing/joining/leaving clubs, RSVPing for upcoming events,
 * inspecting the digital member pass and attendance history, and consulting
 * the AI Club & Event Advisor (with graceful offline fallback and logging).
 */
public class StudentMenu {
    private final Student student;
    private final DataStore store;
    private final FileManager files;
    private final ClubService service = new ClubService();

    public StudentMenu(Student student, DataStore store, FileManager files) {
        this.student = student;
        this.store = store;
        this.files = files;
    }

    /** Runs the student menu loop until the user chooses Logout. */
    public void run(Scanner in) {
        boolean running = true;
        while (running) {
            Member profile = store.findMember(student.getMemberId());
            String label = profile == null ? student.getUsername()
                    : profile.getName() + " (" + profile.getTier() + " - " + profile.getPoints() + " pts)";
            System.out.println();
            System.out.println("====================================================");
            System.out.println("  STUDENT PORTAL  |  " + label);
            System.out.println("====================================================");
            System.out.println("  1. Browse & search clubs (join a club)");
            System.out.println("  2. My club memberships (view / leave)");
            System.out.println("  3. Upcoming events (browse & RSVP)");
            System.out.println("  4. My event registrations");
            System.out.println("  5. Digital member pass");
            System.out.println("  6. Attendance history");
            System.out.println("  7. AI Club Advisor (personalized recommendations)");
            System.out.println("  0. Logout");
            System.out.println("----------------------------------------------------");

            int choice = InputReader.readInt(in, "Choose an option: ");
            switch (choice) {
                case 0:
                    running = false;
                    break;
                case 1:
                    browseAndJoinClubs(in);
                    break;
                case 2:
                    viewAndLeaveMemberships(in);
                    break;
                case 3:
                    browseAndRegisterEvents(in);
                    break;
                case 4:
                    showMyRegistrations();
                    break;
                case 5:
                    showMemberPass();
                    break;
                case 6:
                    showAttendanceHistory();
                    break;
                case 7:
                    askAiAdvisor(in);
                    break;
                default:
                    System.out.println("  Invalid option. Please choose 0-7.");
                    break;
            }
        }
    }

    private void browseAndJoinClubs(Scanner in) {
        System.out.println();
        System.out.print("Search by name, category, or keyword (Enter for all): ");
        String term = in.nextLine().trim();
        Club[] list = term.isEmpty() ? store.getAllClubs() : store.searchClubs(term);
        if (list.length == 0) {
            System.out.println("  No clubs match '" + term + "'.");
            return;
        }
        System.out.println();
        System.out.printf("%-4s %-28s %-15s %-11s %s%n",
                "ID", "Club Name", "Category", "Seats", "Status");
        System.out.println("------------------------------------------------------------------------");
        for (int i = 0; i < list.length; i++) {
            Club c = list[i];
            String status = store.isMemberOf(student.getMemberId(), c.getId()) ? "JOINED"
                    : (c.isFull() ? "FULL" : "OPEN");
            System.out.printf("%-4s %-28s %-15s %3d / %-5d %s%n",
                    c.getId(), c.getName(), c.getCategory(),
                    c.getMemberCount(), c.getCapacity(), status);
            System.out.println("     " + c.getDescription());
        }
        System.out.println();
        System.out.print("Enter Club ID to join (Enter to go back): ");
        String clubId = in.nextLine().trim();
        if (clubId.isEmpty()) {
            return;
        }
        try {
            service.joinClub(store, student.getMemberId(), clubId);
            files.saveQuietly(store);
            Club joined = store.findClub(clubId);
            System.out.println("  Joined " + joined.getName() + " successfully!");
        } catch (BusinessRuleException e) {
            System.out.println("  [Notice] " + e.getMessage());
        }
    }

    private void viewAndLeaveMemberships(Scanner in) {
        Club[] joined = store.getClubsOfMember(student.getMemberId());
        System.out.println();
        System.out.println("--- My Club Memberships (" + joined.length + ") ---");
        if (joined.length == 0) {
            System.out.println("  You have not joined any clubs yet.");
            return;
        }
        for (int i = 0; i < joined.length; i++) {
            System.out.printf("  %-4s %-28s [%s] (%d/%d members)%n",
                    joined[i].getId(), joined[i].getName(), joined[i].getCategory(),
                    joined[i].getMemberCount(), joined[i].getCapacity());
        }
        System.out.println();
        System.out.print("Enter a Club ID to leave (Enter to go back): ");
        String clubId = in.nextLine().trim();
        if (clubId.isEmpty()) {
            return;
        }
        if (!InputReader.confirm(in, "Confirm leaving club " + clubId + "?")) {
            return;
        }
        try {
            service.leaveClub(store, student.getMemberId(), clubId);
            files.saveQuietly(store);
            System.out.println("  Membership removed.");
        } catch (BusinessRuleException e) {
            System.out.println("  [Notice] " + e.getMessage());
        }
    }

    private void browseAndRegisterEvents(Scanner in) {
        Event[] upcoming = store.getUpcomingEvents(FileManager.today());
        System.out.println();
        System.out.println("--- Upcoming Campus Events ---");
        if (upcoming.length == 0) {
            System.out.println("  No upcoming events scheduled.");
            return;
        }
        System.out.printf("%-5s %-25s %-12s %-23s %-8s %-6s %s%n",
                "ID", "Event", "Date", "Location", "Pax", "Pts", "Status");
        System.out.println("----------------------------------------------------------------------------------------");
        for (int i = 0; i < upcoming.length; i++) {
            Event e = upcoming[i];
            String status = store.isRegistered(student.getMemberId(), e.getId()) ? "RSVP'D"
                    : (e.isFull() ? "FULL" : "OPEN");
            System.out.printf("%-5s %-25s %-12s %-23s %2d / %-3d +%-5d %s%n",
                    e.getId(), e.getName(), e.getDate(), e.getLocation(),
                    e.getRegCount(), e.getCapacity(), e.getPointsAwarded(), status);
        }
        System.out.println();
        System.out.print("Enter Event ID to register (Enter to go back): ");
        String eventId = in.nextLine().trim();
        if (eventId.isEmpty()) {
            return;
        }
        try {
            service.registerForEvent(store, student.getMemberId(), eventId);
            files.saveQuietly(store);
            Event ev = store.findEvent(eventId);
            System.out.println("  Registered for " + ev.getName() + " on " + ev.getDate() + "!");
        } catch (BusinessRuleException e) {
            System.out.println("  [Notice] " + e.getMessage());
        }
    }

    private void showMyRegistrations() {
        Event[] registered = store.getRegisteredEvents(student.getMemberId());
        System.out.println();
        System.out.println("--- My Event Registrations (" + registered.length + ") ---");
        if (registered.length == 0) {
            System.out.println("  You have no event registrations.");
            return;
        }
        for (int i = 0; i < registered.length; i++) {
            Event e = registered[i];
            boolean checkedIn = store.hasAttended(student.getMemberId(), e.getId());
            System.out.printf("  %-5s %-25s | %s | %-22s | %s%n",
                    e.getId(), e.getName(), e.getDate(), e.getLocation(),
                    checkedIn ? "Checked in" : "Registered");
        }
    }

    private void showMemberPass() {
        Member m = store.findMember(student.getMemberId());
        if (m == null) {
            System.out.println("  No member profile is linked to your account.");
            return;
        }
        String today = FileManager.today();
        String status = m.isExpired(today) ? "EXPIRED" : "ACTIVE";
        int toNext = m.getPointsToNextTier();
        String tierNote = toNext == 0 ? "Top tier unlocked"
                : toNext + " pts to next tier";
        Club[] joined = store.getClubsOfMember(m.getId());

        System.out.println();
        System.out.println("+--------------------------------------------------+");
        System.out.printf("|  CLUBHUB DIGITAL PASS               [%6s]     |%n", m.getTier().toUpperCase());
        System.out.println("+--------------------------------------------------+");
        System.out.printf("|  Name      : %-35s |%n", m.getName());
        System.out.printf("|  Member ID : %-35s |%n", m.getId());
        System.out.printf("|  Email     : %-35s |%n", m.getEmail());
        System.out.printf("|  Points    : %-35s |%n", m.getPoints() + " pts (" + tierNote + ")");
        System.out.printf("|  Valid Thru: %-35s |%n", m.getExpiry() + " (" + status + ")");
        System.out.printf("|  Clubs     : %-35s |%n", joined.length + " active membership(s)");
        System.out.println("+--------------------------------------------------+");
    }

    private void showAttendanceHistory() {
        Attendance[] history = store.getAttendanceOfMember(student.getMemberId());
        System.out.println();
        System.out.println("--- Verified Attendance History (" + history.length + ") ---");
        if (history.length == 0) {
            System.out.println("  No verified event check-ins yet.");
            return;
        }
        for (int i = 0; i < history.length; i++) {
            Event e = store.findEvent(history[i].getEventId());
            String title = e == null ? history[i].getEventId() : e.getName();
            String pts = e == null ? "" : " (+" + e.getPointsAwarded() + " pts)";
            System.out.println("  " + history[i].getDate() + "  " + title + pts);
        }
    }

    /**
     * Routes the student's interests through AIHelper.ask(String).
     * Catches AIServiceException for a graceful local fallback and logs every
     * reply shown to the user into data/ai_log.txt.
     */
    private void askAiAdvisor(Scanner in) {
        System.out.println();
        System.out.println("=== AI Club Advisor ===");
        System.out.println("Describe your interests, skills, or goals (e.g. 'coding, climate action, or chess').");
        String interest = InputReader.readText(in, "Your interests: ");
        Member profile = store.findMember(student.getMemberId());
        String prompt = buildAdvisorPrompt(interest, profile);

        String reply;
        try {
            AIHelper helper = new AIHelper();
            System.out.println("  Contacting AI advisor...");
            reply = helper.ask(prompt);
        } catch (AIServiceException e) {
            System.out.println();
            System.out.println("  [AI service unavailable: " + e.getMessage() + "]");
            System.out.println("  Showing an offline recommendation matched from campus club data:");
            reply = offlineClubRecommendation(interest);
        }

        System.out.println();
        System.out.println("Advisor:");
        System.out.println("  " + reply);
        try {
            files.appendAiLog(student.getUsername(), "student-advisor", interest, reply);
        } catch (IOException e) {
            System.out.println("  [Warning] Could not write to data/ai_log.txt: " + e.getMessage());
        }
    }

    private String buildAdvisorPrompt(String interest, Member profile) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are a helpful Universiti Malaya campus club advisor.\n");
        sb.append("Student interests: \"").append(interest).append("\".\n");
        if (profile != null) {
            sb.append("Student: ").append(profile.getName())
                    .append(", ").append(profile.getPoints())
                    .append(" points (").append(profile.getTier()).append(" tier).\n");
        }
        Club[] joined = store.getClubsOfMember(student.getMemberId());
        if (joined.length > 0) {
            sb.append("Already joined: ");
            for (int i = 0; i < joined.length; i++) {
                if (i > 0) {
                    sb.append(", ");
                }
                sb.append(joined[i].getName());
            }
            sb.append(".\n");
        }
        Club[] clubs = store.getAllClubs();
        sb.append("Campus club directory:\n");
        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            sb.append("- ").append(c.getId()).append(" ").append(c.getName())
                    .append(" [").append(c.getCategory()).append("]: ")
                    .append(c.getDescription())
                    .append(" (").append(c.getMemberCount()).append("/").append(c.getCapacity()).append(")\n");
        }
        sb.append("Recommend up to 2 clubs from the directory above (prioritise clubs not yet joined). ")
                .append("Give one concise sentence per club explaining the match. ")
                .append("Keep total reply under 80 words in plain ASCII text.");
        return sb.toString();
    }

    /** Keyword-scoring local fallback using plain arrays only (no collections). */
    private String offlineClubRecommendation(String interest) {
        Club[] clubs = store.getAllClubs();
        if (clubs.length == 0) {
            return "No clubs are available in the directory yet.";
        }
        String[] words = interest.toLowerCase().split("[^a-z0-9]+");
        int[] scores = new int[clubs.length];

        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            String haystack = (c.getName() + " " + c.getCategory() + " " + c.getDescription()).toLowerCase();
            int score = 0;
            for (int w = 0; w < words.length; w++) {
                if (words[w].length() >= 3 && !isStopWord(words[w]) && haystack.contains(words[w])) {
                    score += 5;
                }
            }
            if (!store.isMemberOf(student.getMemberId(), c.getId())) {
                score += 2; // nudge towards new clubs
            }
            if (!c.isFull()) {
                score += 1;
            }
            scores[i] = score;
        }

        int firstIdx = 0;
        int secondIdx = clubs.length > 1 ? 1 : -1;
        for (int i = 1; i < clubs.length; i++) {
            if (scores[i] > scores[firstIdx]) {
                secondIdx = firstIdx;
                firstIdx = i;
            } else if (secondIdx == -1 || i != firstIdx && scores[i] > scores[secondIdx]) {
                secondIdx = i;
            }
        }

        Club top1 = clubs[firstIdx];
        StringBuilder sb = new StringBuilder();
        sb.append("Top match: ").append(top1.getName())
                .append(" [").append(top1.getCategory()).append("] - ")
                .append(top1.getDescription());
        if (secondIdx >= 0 && secondIdx != firstIdx) {
            Club top2 = clubs[secondIdx];
            sb.append(" Also consider: ").append(top2.getName())
                    .append(" [").append(top2.getCategory()).append("] (")
                    .append(top2.getAvailableSlots()).append(" open slots).");
        }
        return sb.toString();
    }

    /** Filters common filler words so offline keyword scoring stays accurate. */
    private static boolean isStopWord(String word) {
        String[] ignored = {
            "and", "the", "for", "with", "into", "from", "that", "this",
            "have", "like", "love", "enjoy", "want", "some", "more", "club", "clubs"
        };
        for (int i = 0; i < ignored.length; i++) {
            if (ignored[i].equals(word)) {
                return true;
            }
        }
        return false;
    }
}
