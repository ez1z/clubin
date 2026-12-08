import java.util.Scanner;

/**
 * Student account. Students browse and join clubs, register for
 * events, view their member card and attendance history, and (from
 * Plan 3) receive AI recommendations. Overrides showMenu() to run
 * the student menu instead of the admin one.
 */
public class Student extends User {

    public Student(String username, String pin, String memberId) {
        super(username, pin, memberId);
    }

    @Override
    public String getRole() {
        return "student";
    }

    @Override
    public void showMenu(Scanner in, DataStore store) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("=== Student Menu ===");
            System.out.println("1. Clubs list / search");
            System.out.println("2. My memberships");
            System.out.println("3. Upcoming events / register");
            System.out.println("4. My event registrations");
            System.out.println("5. Member card");
            System.out.println("6. Attendance history");
            System.out.println("7. AI assistant (club recommendations)");
            System.out.println("0. Logout");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                browseClubs(in, store);
            } else if (choice == 2) {
                showMemberships(store);
            } else if (choice == 3) {
                browseEvents(in, store);
            } else if (choice == 4) {
                showRegistrations(store);
            } else if (choice == 5) {
                showMemberCard(store);
            } else if (choice == 6) {
                showAttendanceHistory(store);
            } else if (choice == 7) {
                askAssistant(in, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    /** Lists clubs, optionally filtered by a search term, and lets the student join one. */
    private void browseClubs(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Search term (blank to list all clubs): ");
        String term = in.nextLine().trim();
        Club[] list;
        if (term.isEmpty()) {
            list = store.getAllClubs();
        } else {
            list = store.searchClubs(term);
        }
        if (list.length == 0) {
            System.out.println("No clubs match your search.");
            return;
        }
        System.out.println();
        System.out.println("ID   Name                       Members");
        System.out.println("--------------------------------------");
        for (int i = 0; i < list.length; i++) {
            System.out.printf("%-4s %-26s %d / %d%n",
                    list[i].getId(), list[i].getName(),
                    list[i].getMemberCount(), list[i].getCapacity());
        }
        joinClub(in, store, list);
    }

    /** Offers to join one of the listed clubs with the business rules applied. */
    private void joinClub(Scanner in, DataStore store, Club[] list) {
        System.out.println();
        System.out.print("Enter a club ID to join (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        boolean listed = false;
        for (int i = 0; i < list.length; i++) {
            if (list[i].getId().equals(id)) {
                listed = true;
                break;
            }
        }
        Club club = store.findClub(id);
        if (club == null || !listed) {
            System.out.println("That club is not in the list above.");
            return;
        }
        Member member = store.findMember(getMemberId());
        if (member == null) {
            System.out.println("No member profile is linked to your account. Please contact an admin.");
            return;
        }
        if (store.isMemberOf(member.getId(), club.getId())) {
            System.out.println("You are already a member of " + club.getName() + ".");
            return;
        }
        if (club.isFull()) {
            System.out.println(club.getName() + " is full (" + club.getMemberCount()
                    + "/" + club.getCapacity() + ").");
            return;
        }
        if (member.isExpired(FileManager.today())) {
            System.out.println("Your membership expired on " + member.getExpiry()
                    + ". Please renew before joining a club.");
            return;
        }
        store.addMembership(new Membership(member.getId(), club.getId()));
        club.addMember();
        System.out.println("You joined " + club.getName() + "!");
    }

    /** Shows the clubs this student belongs to. */
    private void showMemberships(DataStore store) {
        Club[] joined = store.getClubsOfMember(getMemberId());
        System.out.println();
        if (joined.length == 0) {
            System.out.println("You have not joined any club yet.");
            return;
        }
        System.out.println("Your memberships:");
        for (int i = 0; i < joined.length; i++) {
            if (joined[i] == null) {
                continue; // membership of a deleted club
            }
            System.out.println("  " + joined[i].getId() + "  " + joined[i].getName()
                    + " (" + joined[i].getMemberCount() + "/" + joined[i].getCapacity() + " members)");
        }
    }

    /** Lists upcoming events and lets the student register for one. */
    private void browseEvents(Scanner in, DataStore store) {
        String today = FileManager.today();
        Event[] all = store.getAllEvents();
        Event[] upcoming = new Event[all.length];
        int count = 0;
        for (int i = 0; i < all.length; i++) {
            if (all[i].isUpcoming(today)) {
                upcoming[count] = all[i];
                count++;
            }
        }
        System.out.println();
        if (count == 0) {
            System.out.println("No upcoming events.");
            return;
        }
        System.out.println("Upcoming events:");
        System.out.println("ID   Club          Event                     Date        Location         Pax      Points");
        System.out.println("---------------------------------------------------------------------------------------------");
        for (int i = 0; i < count; i++) {
            Event e = upcoming[i];
            Club club = store.findClub(e.getClubId());
            String clubName = club == null ? e.getClubId() : club.getName();
            System.out.printf("%-4s %-13s %-25s %-11s %-16s %d / %-4d %d%n",
                    e.getId(), clubName, e.getName(), e.getDate(), e.getLocation(),
                    e.getRegCount(), e.getCapacity(), e.getPointsAwarded());
        }
        registerForEvent(in, store, upcoming, count);
    }

    /** Registers the student for one of the listed events with the business rules applied. */
    private void registerForEvent(Scanner in, DataStore store, Event[] upcoming, int count) {
        System.out.println();
        System.out.print("Enter an event ID to register (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Event event = null;
        for (int i = 0; i < count; i++) {
            if (upcoming[i].getId().equals(id)) {
                event = upcoming[i];
                break;
            }
        }
        if (event == null) {
            System.out.println("That event is not in the list above.");
            return;
        }
        Member member = store.findMember(getMemberId());
        if (member == null) {
            System.out.println("No member profile is linked to your account. Please contact an admin.");
            return;
        }
        if (store.isRegistered(member.getId(), event.getId())) {
            System.out.println("You are already registered for " + event.getName() + ".");
            return;
        }
        if (event.isFull()) {
            System.out.println(event.getName() + " is full (" + event.getRegCount()
                    + "/" + event.getCapacity() + ").");
            return;
        }
        if (member.isExpired(FileManager.today())) {
            System.out.println("Your membership expired on " + member.getExpiry()
                    + ". Please renew before registering.");
            return;
        }
        store.addRegistration(new Registration(member.getId(), event.getId()));
        event.addRegistration();
        System.out.println("Registered for " + event.getName() + "!");
    }

    /** Lists the events this student registered for. */
    private void showRegistrations(DataStore store) {
        Registration[] all = store.getAllRegistrations();
        int found = 0;
        for (int i = 0; i < all.length; i++) {
            if (all[i].getMemberId().equals(getMemberId())) {
                found++;
            }
        }
        System.out.println();
        if (found == 0) {
            System.out.println("You have no event registrations.");
            return;
        }
        System.out.println("Your registrations:");
        for (int i = 0; i < all.length; i++) {
            if (!all[i].getMemberId().equals(getMemberId())) {
                continue;
            }
            Event e = store.findEvent(all[i].getEventId());
            if (e == null) {
                System.out.println("  " + all[i].getEventId() + "  (event deleted)");
            } else {
                System.out.println("  " + e.getId() + "  " + e.getName() + " on "
                        + e.getDate() + " at " + e.getLocation());
            }
        }
    }

    /** Prints the member card with loyalty tier, points and expiry. */
    private void showMemberCard(DataStore store) {
        Member member = store.findMember(getMemberId());
        System.out.println();
        if (member == null) {
            System.out.println("No member profile is linked to your account.");
            return;
        }
        System.out.println("+------------------------------------+");
        System.out.println("| ClubHub - " + member.getTier() + " Member");
        System.out.println("| Name    : " + member.getName());
        System.out.println("| ID      : " + member.getId());
        System.out.println("| Email   : " + member.getEmail());
        System.out.println("| Points  : " + member.getPoints());
        System.out.println("| Valid   : until " + member.getExpiry());
        System.out.println("+------------------------------------+");
        if (member.isExpired(FileManager.today())) {
            System.out.println("Your membership has EXPIRED. Please renew.");
        }
    }

    /** Prints the events this student attended. */
    private void showAttendanceHistory(DataStore store) {
        Attendance[] history = store.getAttendanceOfMember(getMemberId());
        System.out.println();
        if (history.length == 0) {
            System.out.println("No attendance records yet.");
            return;
        }
        System.out.println("Attendance history:");
        for (int i = 0; i < history.length; i++) {
            Event e = store.findEvent(history[i].getEventId());
            String name = e == null ? history[i].getEventId() : e.getName();
            System.out.println("  " + history[i].getDate() + "  " + name);
        }
    }

    // ---------- AI assistant (Plan 3) ----------

    /**
     * Ask the AI assistant for club recommendations. On AIServiceException
     * the local fallback runs and the menu continues without a crash.
     */
    private void askAssistant(Scanner in, DataStore store) {
        System.out.println();
        System.out.println("=== AI Assistant ===");
        System.out.println("Tell the assistant what you like (e.g. 'I enjoy strategy");
        System.out.println("games and teamwork sports'). It will recommend clubs.");
        String interest = InputReader.readText(in, "Your interests: ");
        Member member = store.findMember(getMemberId());
        String prompt = buildPrompt(interest, member, store);

        String reply;
        try {
            AIHelper helper = new AIHelper();
            System.out.println();
            System.out.println("Thinking...");
            reply = helper.ask(prompt);
        } catch (AIServiceException e) {
            System.out.println();
            System.out.println("[AI service unavailable: " + e.getMessage() + "]");
            System.out.println("Showing a recommendation based on your local data instead:");
            reply = localRecommendation(interest, member, store);
        }
        System.out.println();
        System.out.println("Assistant: " + reply);
        logAiReply(interest, reply);
    }

    /** Builds the prompt with the student's profile and the club catalogue. */
    private String buildPrompt(String interest, Member member, DataStore store) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are a friendly campus club advisor. A student says: \"")
                .append(interest).append("\".\n");
        if (member != null) {
            sb.append("Student profile: name ").append(member.getName())
                    .append(", loyalty points ").append(member.getPoints())
                    .append(" (").append(member.getTier()).append(" tier).\n");
        }
        Club[] joined = store.getClubsOfMember(getMemberId());
        if (joined.length > 0) {
            sb.append("Clubs already joined: ");
            for (int i = 0; i < joined.length; i++) {
                if (joined[i] == null) {
                    continue;
                }
                if (i > 0) {
                    sb.append(", ");
                }
                sb.append(joined[i].getName());
            }
            sb.append(".\n");
        }
        Club[] clubs = store.getAllClubs();
        sb.append("Available clubs: ");
        for (int i = 0; i < clubs.length; i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(clubs[i].getName())
                    .append(" (").append(clubs[i].getMemberCount())
                    .append("/").append(clubs[i].getCapacity()).append(" members)");
        }
        sb.append(".\n");
        sb.append("Recommend at most 2 clubs from the list that match the student's")
                .append(" interests. For each, give a one-sentence reason. Keep the")
                .append(" whole reply under 80 words. Do not invent clubs.")
                .append(" Use plain ASCII characters only (no em-dashes, emoji or")
                .append(" special symbols) because the reply is shown in a Windows console.");
        return sb.toString();
    }

    /** Offline fallback: picks the two least-joined clubs as a nudge. */
    private String localRecommendation(String interest, Member member, DataStore store) {
        Club[] clubs = store.getAllClubs();
        if (clubs.length == 0) {
            return "There are no clubs registered yet - please check back later.";
        }
        Club first = clubs[0];
        Club second = clubs.length > 1 ? clubs[1] : null;
        for (int i = 1; i < clubs.length; i++) {
            if (clubs[i].getMemberCount() < first.getMemberCount()) {
                second = first;
                first = clubs[i];
            } else if (second == null || clubs[i].getMemberCount() < second.getMemberCount()) {
                second = clubs[i];
            }
        }
        Club[] joined = store.getClubsOfMember(getMemberId());
        String line = "Based on your interests, the clubs with the most open slots right"
                + " now are " + first.getName() + " and "
                + (second == null ? "" : second.getName() + ". ");
        if (joined.length == 0) {
            line += "Use option 1 to browse and join one.";
        } else {
            line += "You already belong to " + joined.length + " club(s) -"
                    + " joining another is a great way to try something new.";
        }
        return line;
    }

    /** Appends every AI reply shown to a user to data/ai_log.txt. */
    private void logAiReply(String prompt, String reply) {
        try {
            new FileManager().appendAiLog(FileManager.today() + " | user=" + getUsername()
                    + " | prompt=" + singleLine(prompt) + " | reply=" + singleLine(reply));
        } catch (java.io.IOException e) {
            System.out.println("(Could not write the AI log: " + e.getMessage() + ")");
        }
    }

    /** Collapses line breaks so one log entry stays on one line. */
    private static String singleLine(String text) {
        return text.replace("\r", " ").replace("\n", " ");
    }
}
