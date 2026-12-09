package ui;

import ai.AIHelper;
import exception.AIServiceException;
import exception.BusinessRuleException;
import model.Attendance;
import model.Club;
import model.Event;
import model.Member;
import model.Student;
import service.ClubService;
import service.ReportService;
import storage.DataStore;
import storage.FileManager;
import java.io.IOException;
import java.time.LocalDate;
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
            System.out.println("  4. My event registrations (view / cancel RSVP)");
            System.out.println("  5. Digital member pass");
            System.out.println("  6. Attendance history");
            System.out.println("  7. AI Club Advisor (personalized recommendations)");
            System.out.println("  8. Change my PIN");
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
                    showMyRegistrations(in);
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
                case 8:
                    changePinFlow(in);
                    break;
                default:
                    System.out.println("  Invalid option. Please choose 0-8.");
                    break;
            }
        }
    }

    private void browseAndJoinClubs(Scanner in) {
        System.out.println();
        String term = InputReader.readRawLine(in, "Search by name, category, or keyword (Enter for all): ").trim();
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
                    ReportService.fit(c.getId(), 4), ReportService.fit(c.getName(), 28),
                    ReportService.fit(c.getCategory(), 15),
                    c.getMemberCount(), c.getCapacity(), status);
            System.out.println("     " + c.getDescription());
        }
        System.out.println();
        String clubId = InputReader.readRawLine(in, "Enter Club ID to join (Enter to go back): ").trim();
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
        String clubId = InputReader.readRawLine(in, "Enter a Club ID to leave (Enter to go back): ").trim();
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
                    ReportService.fit(e.getId(), 5), ReportService.fit(e.getName(), 25),
                    e.getDate(), ReportService.fit(e.getLocation(), 23),
                    e.getRegCount(), e.getCapacity(), e.getPointsAwarded(), status);
        }
        System.out.println();
        String eventId = InputReader.readRawLine(in, "Enter Event ID to register (Enter to go back): ").trim();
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

    private void showMyRegistrations(Scanner in) {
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
                    ReportService.fit(e.getId(), 5), ReportService.fit(e.getName(), 25),
                    e.getDate(), ReportService.fit(e.getLocation(), 22),
                    checkedIn ? "Checked in" : "Registered");
        }
        System.out.println();
        String eventId = InputReader.readRawLine(in, "Enter Event ID to cancel RSVP (Enter to go back): ").trim();
        if (eventId.isEmpty()) {
            return;
        }
        if (!InputReader.confirm(in, "Cancel RSVP for event " + eventId + "?")) {
            return;
        }
        try {
            service.cancelRegistration(store, student.getMemberId(), eventId);
            files.saveQuietly(store);
            System.out.println("  RSVP cancelled.");
        } catch (BusinessRuleException e) {
            System.out.println("  [Notice] " + e.getMessage());
        }
    }

    private void showMemberPass() {
        Member m = store.findMember(student.getMemberId());
        if (m == null) {
            System.out.println("  No member profile is linked to your account.");
            return;
        }
        LocalDate todayDate = LocalDate.now();
        String today = todayDate.toString();
        String cutoff = todayDate.plusDays(30).toString();
        String status = m.getStatus(today, cutoff);
        int toNext = m.getPointsToNextTier();
        String tierNote = toNext == 0 ? "Top tier unlocked"
                : toNext + " pts to next tier";
        Club[] joined = store.getClubsOfMember(m.getId());

        System.out.println();
        System.out.println("+--------------------------------------------------+");
        System.out.printf("|  CLUBHUB DIGITAL PASS               [%6s]     |%n", m.getTier().toUpperCase());
        System.out.println("+--------------------------------------------------+");
        System.out.printf("|  Name      : %-35s |%n", ReportService.fit(m.getName(), 35));
        System.out.printf("|  Member ID : %-35s |%n", ReportService.fit(m.getId(), 35));
        System.out.printf("|  Email     : %-35s |%n", ReportService.fit(m.getEmail(), 35));
        System.out.printf("|  Points    : %-35s |%n", ReportService.fit(m.getPoints() + " pts (" + tierNote + ")", 35));
        System.out.printf("|  Valid Thru: %-35s |%n", ReportService.fit(m.getExpiry() + " (" + status + ")", 35));
        System.out.printf("|  Clubs     : %-35s |%n", ReportService.fit(joined.length + " active membership(s)", 35));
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

    private void changePinFlow(Scanner in) {
        System.out.println();
        System.out.println("=== Change My PIN ===");
        String currentPin = InputReader.readPin(in, "Current 4-digit PIN: ");
        if (!student.checkPin(currentPin)) {
            System.out.println("  Incorrect current PIN.");
            return;
        }
        String newPin;
        while (true) {
            newPin = InputReader.readPin(in, "New 4-digit PIN: ");
            if (ClubService.isWeakPin(newPin)) {
                System.out.println("  Please choose a stronger PIN (avoid 4 identical digits).");
                continue;
            }
            if (newPin.equals(currentPin)) {
                System.out.println("  New PIN must differ from your current PIN.");
                continue;
            }
            String confirmPin = InputReader.readPin(in, "Confirm new PIN: ");
            if (!newPin.equals(confirmPin)) {
                System.out.println("  PINs do not match. Please try again.");
                continue;
            }
            break;
        }
        student.changePin(newPin);
        files.saveQuietly(store);
        System.out.println("  PIN updated successfully.");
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
            String[] tokens = (c.getName() + " " + c.getCategory() + " " + c.getDescription())
                    .toLowerCase().split("[^a-z0-9]+");
            int score = 0;
            for (int w = 0; w < words.length; w++) {
                String q = words[w];
                if (!isSearchKeyword(q)) {
                    continue;
                }
                if (matchesClubTokens(tokens, q)) {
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

    private static boolean isSearchKeyword(String word) {
        if (word == null || word.isEmpty()) {
            return false;
        }
        String[] shortAllowed = {"ai", "ml", "ui", "ux", "cs", "it", "sdg"};
        for (int i = 0; i < shortAllowed.length; i++) {
            if (shortAllowed[i].equals(word)) {
                return true;
            }
        }
        return word.length() >= 3 && !isStopWord(word);
    }

    /** Matches exact tokens or meaningful word-stem prefixes without middle-of-word false positives. */
    private static boolean matchesClubTokens(String[] tokens, String query) {
        for (int i = 0; i < tokens.length; i++) {
            String tok = tokens[i];
            if (tok.equals(query)) {
                return true;
            }
            if (query.length() >= 4 && (tok.startsWith(query) || query.startsWith(tok) && tok.length() >= 4)) {
                return true;
            }
            if (query.length() == 3 && tok.startsWith(query) && tok.length() <= 5) {
                return true;
            }
        }
        return false;
    }

    /** Filters common filler words so offline keyword scoring stays accurate. */
    private static boolean isStopWord(String word) {
        String[] ignored = {
            "and", "the", "for", "with", "into", "from", "that", "this",
            "have", "like", "love", "enjoy", "want", "some", "more", "about", "club", "clubs"
        };
        for (int i = 0; i < ignored.length; i++) {
            if (ignored[i].equals(word)) {
                return true;
            }
        }
        return false;
    }
}
