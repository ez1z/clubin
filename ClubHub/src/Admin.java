import java.time.LocalDate;
import java.util.Scanner;

/**
 * Administrator account. Admins see a dashboard, manage members,
 * clubs and events, check students in to events (awarding points)
 * and generate text reports. Overrides showMenu() to run the admin
 * menu instead of the student one.
 */
public class Admin extends User {

    public Admin(String username, String pin, String memberId) {
        super(username, pin, memberId);
    }

    @Override
    public String getRole() {
        return "admin";
    }

    @Override
    public void showMenu(Scanner in, DataStore store) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("=== Admin Menu ===");
            System.out.println("1. Dashboard");
            System.out.println("2. Manage members");
            System.out.println("3. Manage clubs");
            System.out.println("4. Manage events");
            System.out.println("5. Event check-in");
            System.out.println("6. Reports");
            System.out.println("0. Logout");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                showDashboard(store);
            } else if (choice == 2) {
                manageMembers(in, store);
            } else if (choice == 3) {
                manageClubs(in, store);
            } else if (choice == 4) {
                manageEvents(in, store);
            } else if (choice == 5) {
                checkIn(in, store);
            } else if (choice == 6) {
                reports(in, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    // ---------- dashboard ----------

    /** Prints record counts and member statistics. */
    private void showDashboard(DataStore store) {
        String today = FileManager.today();
        int expired = 0;
        int totalPoints = 0;
        Member[] members = store.getAllMembers();
        for (int i = 0; i < members.length; i++) {
            if (members[i].isExpired(today)) {
                expired++;
            }
            totalPoints += members[i].getPoints();
        }
        System.out.println();
        System.out.println("=== Dashboard (" + today + ") ===");
        System.out.println("Members        : " + store.getMemberCount()
                + " (" + expired + " expired)");
        System.out.println("Clubs          : " + store.getClubCount());
        System.out.println("Events         : " + store.getEventCount());
        System.out.println("Memberships    : " + store.getMembershipCount());
        System.out.println("Registrations  : " + store.getRegistrationCount());
        System.out.println("Check-ins      : " + store.getAttendanceCount());
        System.out.println("Loyalty points : " + totalPoints + " across all members");
    }

    // ---------- members ----------

    private void manageMembers(Scanner in, DataStore store) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("--- Manage Members ---");
            System.out.println("1. List members");
            System.out.println("2. Add member");
            System.out.println("3. Edit member");
            System.out.println("4. Renew membership (+1 year)");
            System.out.println("5. Delete member");
            System.out.println("0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                listMembers(store);
            } else if (choice == 2) {
                addMember(in, store);
            } else if (choice == 3) {
                editMember(in, store);
            } else if (choice == 4) {
                renewMember(in, store);
            } else if (choice == 5) {
                deleteMember(in, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    private void listMembers(DataStore store) {
        Member[] members = store.getAllMembers();
        System.out.println();
        if (members.length == 0) {
            System.out.println("No members registered.");
            return;
        }
        String today = FileManager.today();
        System.out.println("ID    Name                   Email                    Points Tier    Expires");
        System.out.println("----------------------------------------------------------------------------------");
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            String status = m.isExpired(today) ? "EXPIRED" : "";
            System.out.printf("%-5s %-22s %-24s %-6d %-7s %-10s %s%n",
                    m.getId(), m.getName(), m.getEmail(), m.getPoints(),
                    m.getTier(), m.getExpiry(), status);
        }
    }

    private void addMember(Scanner in, DataStore store) {
        System.out.println();
        String id = nextMemberId(store);
        String name = InputReader.readText(in, "Name: ");
        String email = InputReader.readText(in, "Email: ");
        int points = InputReader.readInt(in, "Starting points (0 for a new member): ");
        if (points < 0) {
            points = 0;
        }
        String expiry = LocalDate.now().plusYears(1).toString();
        store.addMember(new Member(id, name, email, points, expiry));
        System.out.println("Member " + id + " added (valid until " + expiry + ").");

        System.out.print("Create a student login account for this member? (y/n): ");
        if (readYesNo(in)) {
            createStudentAccount(in, store, id);
        }
    }

    /** Creates a unique username + pin account bound to a member profile. */
    private void createStudentAccount(Scanner in, DataStore store, String memberId) {
        String username;
        while (true) {
            username = InputReader.readText(in, "Username: ");
            if (store.findUser(username) == null) {
                break;
            }
            System.out.println("That username is already taken.");
        }
        String pin = InputReader.readText(in, "PIN: ");
        store.addUser(new Student(username, pin, memberId));
        System.out.println("Account created. The student can now log in as '" + username + "'.");
    }

    private void editMember(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Member ID to edit (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Member member = store.findMember(id);
        if (member == null) {
            System.out.println("No member with ID " + id + ".");
            return;
        }
        System.out.println("Editing " + member.getId() + " - press Enter to keep the current value.");
        member.setName(readOptionalText(in, "Name", member.getName()));
        member.setEmail(readOptionalText(in, "Email", member.getEmail()));
        member.setPoints(readOptionalInt(in, "Points", member.getPoints()));
        System.out.println("Member updated.");
    }

    /** Extends the expiry date by one year (from today when already expired). */
    private void renewMember(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Member ID to renew (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Member member = store.findMember(id);
        if (member == null) {
            System.out.println("No member with ID " + id + ".");
            return;
        }
        String today = FileManager.today();
        try {
            LocalDate base = LocalDate.parse(member.getExpiry());
            if (member.isExpired(today)) {
                base = LocalDate.parse(today);
            }
            String newExpiry = base.plusYears(1).toString();
            member.setExpiry(newExpiry);
            System.out.println(member.getName() + " renewed. New expiry: " + newExpiry + ".");
        } catch (java.time.format.DateTimeParseException e) {
            System.out.println("The stored expiry date is invalid; please edit the member instead.");
        }
    }

    private void deleteMember(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Member ID to delete (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Member member = store.findMember(id);
        if (member == null) {
            System.out.println("No member with ID " + id + ".");
            return;
        }
        System.out.print("Delete " + member.getName() + " and all related records? (y/n): ");
        if (!readYesNo(in)) {
            System.out.println("Cancelled.");
            return;
        }
        store.deleteMember(id);
        System.out.println("Member " + id + " deleted (memberships, registrations,"
                + " attendance and login account removed).");
    }

    // ---------- clubs ----------

    private void manageClubs(Scanner in, DataStore store) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("--- Manage Clubs ---");
            System.out.println("1. List clubs");
            System.out.println("2. Add club");
            System.out.println("3. Edit club");
            System.out.println("4. Remove member from club");
            System.out.println("5. Delete club");
            System.out.println("0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                listClubs(store);
            } else if (choice == 2) {
                addClub(in, store);
            } else if (choice == 3) {
                editClub(in, store);
            } else if (choice == 4) {
                removeClubMember(in, store);
            } else if (choice == 5) {
                deleteClub(in, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    private void listClubs(DataStore store) {
        Club[] clubs = store.getAllClubs();
        System.out.println();
        if (clubs.length == 0) {
            System.out.println("No clubs registered.");
            return;
        }
        System.out.println("ID   Name                       Members  Status");
        System.out.println("------------------------------------------------");
        for (int i = 0; i < clubs.length; i++) {
            Club c = clubs[i];
            String status = c.isFull() ? "FULL" : "open";
            System.out.printf("%-4s %-26s %d / %-6d %s%n",
                    c.getId(), c.getName(), c.getMemberCount(), c.getCapacity(), status);
        }
    }

    private void addClub(Scanner in, DataStore store) {
        System.out.println();
        String name = InputReader.readText(in, "Club name: ");
        if (store.findClubByName(name) != null) {
            System.out.println("A club with that name already exists.");
            return;
        }
        int capacity = InputReader.readInt(in, "Capacity (max members): ");
        if (capacity <= 0) {
            System.out.println("Capacity must be at least 1.");
            return;
        }
        String id = nextClubId(store);
        store.addClub(new Club(id, name, 0, capacity));
        System.out.println("Club " + id + " " + name + " added.");
    }

    private void editClub(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Club ID to edit (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Club club = store.findClub(id);
        if (club == null) {
            System.out.println("No club with ID " + id + ".");
            return;
        }
        System.out.println("Editing " + club.getId() + " - press Enter to keep the current value.");
        club.setName(readOptionalText(in, "Name", club.getName()));
        while (true) {
            int capacity = readOptionalInt(in, "Capacity", club.getCapacity());
            if (capacity >= club.getMemberCount()) {
                club.setCapacity(capacity);
                break;
            }
            System.out.println("Capacity cannot be lower than the current member count ("
                    + club.getMemberCount() + ").");
        }
        System.out.println("Club updated.");
    }

    private void removeClubMember(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Member ID (blank to go back): ");
        String memberId = in.nextLine().trim();
        if (memberId.isEmpty()) {
            return;
        }
        Member member = store.findMember(memberId);
        if (member == null) {
            System.out.println("No member with ID " + memberId + ".");
            return;
        }
        System.out.print("Club ID: ");
        String clubId = in.nextLine().trim();
        Club club = store.findClub(clubId);
        if (club == null) {
            System.out.println("No club with ID " + clubId + ".");
            return;
        }
        if (!store.isMemberOf(memberId, clubId)) {
            System.out.println(member.getName() + " is not a member of " + club.getName() + ".");
            return;
        }
        store.removeMembership(memberId, clubId);
        club.removeMember();
        System.out.println(member.getName() + " removed from " + club.getName()
                + " (" + club.getMemberCount() + "/" + club.getCapacity() + ").");
    }

    private void deleteClub(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Club ID to delete (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Club club = store.findClub(id);
        if (club == null) {
            System.out.println("No club with ID " + id + ".");
            return;
        }
        System.out.print("Delete " + club.getName() + " and all its memberships? (y/n): ");
        if (!readYesNo(in)) {
            System.out.println("Cancelled.");
            return;
        }
        store.deleteClub(id);
        System.out.println("Club " + id + " deleted.");
    }

    // ---------- events ----------

    private void manageEvents(Scanner in, DataStore store) {
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("--- Manage Events ---");
            System.out.println("1. List events");
            System.out.println("2. Add event");
            System.out.println("3. Edit event");
            System.out.println("4. Delete event");
            System.out.println("0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                listEvents(store);
            } else if (choice == 2) {
                addEvent(in, store);
            } else if (choice == 3) {
                editEvent(in, store);
            } else if (choice == 4) {
                deleteEvent(in, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    private void listEvents(DataStore store) {
        Event[] events = store.getAllEvents();
        System.out.println();
        if (events.length == 0) {
            System.out.println("No events registered.");
            return;
        }
        String today = FileManager.today();
        System.out.println("ID   Club          Event                     Date        Location         Pax      Points");
        System.out.println("---------------------------------------------------------------------------------------------");
        for (int i = 0; i < events.length; i++) {
            Event e = events[i];
            Club club = store.findClub(e.getClubId());
            String clubName = club == null ? e.getClubId() : club.getName();
            String status = e.isUpcoming(today) ? "" : " (past)";
            System.out.printf("%-4s %-13s %-25s %-11s %-16s %d / %-4d %d%s%n",
                    e.getId(), clubName, e.getName(), e.getDate(), e.getLocation(),
                    e.getRegCount(), e.getCapacity(), e.getPointsAwarded(), status);
        }
    }

    private void addEvent(Scanner in, DataStore store) {
        System.out.println();
        String clubId = InputReader.readText(in, "Club ID: ");
        Club club = store.findClub(clubId);
        if (club == null) {
            System.out.println("No club with ID " + clubId + ".");
            return;
        }
        String name = InputReader.readText(in, "Event name: ");
        String date = InputReader.readDate(in, "Date (yyyy-mm-dd): ");
        String location = InputReader.readText(in, "Location: ");
        int capacity = InputReader.readInt(in, "Capacity (max participants): ");
        if (capacity <= 0) {
            System.out.println("Capacity must be at least 1.");
            return;
        }
        int points = InputReader.readInt(in, "Points awarded on check-in: ");
        if (points < 0) {
            points = 0;
        }
        String id = nextEventId(store);
        store.addEvent(new Event(id, clubId, name, date, location, capacity, 0, points));
        System.out.println("Event " + id + " " + name + " added for " + club.getName() + ".");
    }

    private void editEvent(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Event ID to edit (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Event event = store.findEvent(id);
        if (event == null) {
            System.out.println("No event with ID " + id + ".");
            return;
        }
        System.out.println("Editing " + event.getId() + " - press Enter to keep the current value.");
        event.setName(readOptionalText(in, "Name", event.getName()));
        System.out.print("Date [" + event.getDate() + "]: ");
        String date = in.nextLine().trim();
        if (!date.isEmpty()) {
            while (true) {
                try {
                    LocalDate.parse(date);
                    event.setDate(date);
                    break;
                } catch (java.time.format.DateTimeParseException e) {
                    System.out.print("Please enter a date as yyyy-mm-dd (e.g. 2027-01-31): ");
                    date = in.nextLine().trim();
                    if (date.isEmpty()) {
                        break;
                    }
                }
            }
        }
        event.setLocation(readOptionalText(in, "Location", event.getLocation()));
        while (true) {
            int capacity = readOptionalInt(in, "Capacity", event.getCapacity());
            if (capacity >= event.getRegCount()) {
                event.setCapacity(capacity);
                break;
            }
            System.out.println("Capacity cannot be lower than the current registration count ("
                    + event.getRegCount() + ").");
        }
        int points = readOptionalInt(in, "Points awarded", event.getPointsAwarded());
        if (points < 0) {
            points = 0;
        }
        event.setPoints(points);
        System.out.println("Event updated.");
    }

    private void deleteEvent(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Event ID to delete (blank to go back): ");
        String id = in.nextLine().trim();
        if (id.isEmpty()) {
            return;
        }
        Event event = store.findEvent(id);
        if (event == null) {
            System.out.println("No event with ID " + id + ".");
            return;
        }
        System.out.print("Delete " + event.getName() + " and all its registrations? (y/n): ");
        if (!readYesNo(in)) {
            System.out.println("Cancelled.");
            return;
        }
        store.deleteEvent(id);
        System.out.println("Event " + id + " deleted.");
    }

    // ---------- check-in ----------

    /** Marks a registered, unexpired member as attended and awards the event points. */
    private void checkIn(Scanner in, DataStore store) {
        System.out.println();
        System.out.print("Event ID (blank to go back): ");
        String eventId = in.nextLine().trim();
        if (eventId.isEmpty()) {
            return;
        }
        Event event = store.findEvent(eventId);
        if (event == null) {
            System.out.println("No event with ID " + eventId + ".");
            return;
        }
        System.out.print("Member ID: ");
        String memberId = in.nextLine().trim();
        Member member = store.findMember(memberId);
        if (member == null) {
            System.out.println("No member with ID " + memberId + ".");
            return;
        }
        if (member.isExpired(FileManager.today())) {
            System.out.println(member.getName() + "'s membership expired on "
                    + member.getExpiry() + " and cannot check in.");
            return;
        }
        if (!store.isRegistered(memberId, eventId)) {
            System.out.println(member.getName() + " is not registered for " + event.getName() + ".");
            return;
        }
        if (store.hasAttended(memberId, eventId)) {
            System.out.println(member.getName() + " already checked in for " + event.getName() + ".");
            return;
        }
        store.addAttendance(new Attendance(memberId, eventId, FileManager.today()));
        member.addPoints(event.getPointsAwarded());
        System.out.println("Checked in! " + member.getName() + " earned "
                + event.getPointsAwarded() + " point(s). New total: " + member.getPoints()
                + " (" + member.getTier() + " tier).");
    }

    // ---------- reports ----------

    private void reports(Scanner in, DataStore store) {
        FileManager files = new FileManager();
        boolean running = true;
        while (running) {
            System.out.println();
            System.out.println("--- Reports ---");
            System.out.println("1. Members report");
            System.out.println("2. Attendance report");
            System.out.println("3. Expiring memberships (30 days)");
            System.out.println("0. Back");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                running = false;
            } else if (choice == 1) {
                writeMembersReport(files, store);
            } else if (choice == 2) {
                writeAttendanceReport(files, store);
            } else if (choice == 3) {
                writeExpiringReport(files, store);
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    /** Builds and saves the full member list with tiers and expiry status. */
    private void writeMembersReport(FileManager files, DataStore store) {
        String today = FileManager.today();
        StringBuilder sb = new StringBuilder();
        sb.append("CLUBHUB MEMBERS REPORT - ").append(today).append("\n");
        sb.append("==================================================\n");
        sb.append(String.format("%-5s %-22s %-24s %-6s %-7s %-10s %s%n",
                "ID", "Name", "Email", "Pts", "Tier", "Expires", "Status"));
        Member[] members = store.getAllMembers();
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            String status = m.isExpired(today) ? "EXPIRED" : "active";
            sb.append(String.format("%-5s %-22s %-24s %-6d %-7s %-10s %s%n",
                    m.getId(), m.getName(), m.getEmail(), m.getPoints(),
                    m.getTier(), m.getExpiry(), status));
        }
        sb.append("\nTotal members: ").append(members.length).append("\n");
        saveReport(files, "members_report.txt", sb.toString());
    }

    /** Builds and saves every check-in with member and event names. */
    private void writeAttendanceReport(FileManager files, DataStore store) {
        String today = FileManager.today();
        Attendance[] all = store.getAllAttendance();
        StringBuilder sb = new StringBuilder();
        sb.append("CLUBHUB ATTENDANCE REPORT - ").append(today).append("\n");
        sb.append("==================================================\n");
        sb.append(String.format("%-10s %-5s %-22s %-5s %-25s %s%n",
                "Date", "ID", "Member", "EvID", "Event", "Points"));
        for (int i = 0; i < all.length; i++) {
            Member member = store.findMember(all[i].getMemberId());
            String memberName = member == null ? all[i].getMemberId() : member.getName();
            Event event = store.findEvent(all[i].getEventId());
            String eventName = event == null ? all[i].getEventId() : event.getName();
            String points = event == null ? "-" : String.valueOf(event.getPointsAwarded());
            sb.append(String.format("%-10s %-5s %-22s %-5s %-25s %s%n",
                    all[i].getDate(), all[i].getMemberId(), memberName,
                    all[i].getEventId(), eventName, points));
        }
        sb.append("\nTotal check-ins: ").append(all.length).append("\n");
        saveReport(files, "attendance_report.txt", sb.toString());
    }

    /** Builds and saves members whose membership is expired or expires within 30 days. */
    private void writeExpiringReport(FileManager files, DataStore store) {
        String today = FileManager.today();
        LocalDate limit = LocalDate.now().plusDays(30);
        Member[] members = store.getAllMembers();
        StringBuilder sb = new StringBuilder();
        sb.append("CLUBHUB EXPIRING MEMBERSHIPS - ").append(today).append("\n");
        sb.append("==================================================\n");
        sb.append("Members expired or expiring by ").append(limit).append(":\n\n");
        int found = 0;
        for (int i = 0; i < members.length; i++) {
            Member m = members[i];
            try {
                LocalDate expiry = LocalDate.parse(m.getExpiry());
                if (!expiry.isAfter(limit)) {
                    String status = m.isExpired(today) ? "EXPIRED" : "expiring soon";
                    sb.append(String.format("%-5s %-22s %-10s %s%n",
                            m.getId(), m.getName(), m.getExpiry(), status));
                    found++;
                }
            } catch (java.time.format.DateTimeParseException e) {
                sb.append(String.format("%-5s %-22s %-10s %s%n",
                        m.getId(), m.getName(), m.getExpiry(), "invalid date"));
                found++;
            }
        }
        if (found == 0) {
            sb.append("(none)\n");
        }
        sb.append("\nMembers needing attention: ").append(found).append("\n");
        saveReport(files, "expiring_report.txt", sb.toString());
    }

    /** Saves one report file, warning instead of crashing on I/O errors. */
    private void saveReport(FileManager files, String name, String content) {
        try {
            files.writeReport(name, content);
        } catch (java.io.IOException e) {
            System.out.println("Could not write the report: " + e.getMessage());
        }
    }

    // ---------- small input helpers ----------

    /** Reads y/n, re-prompting until one of them is entered. */
    private boolean readYesNo(Scanner in) {
        while (true) {
            String text = in.nextLine().trim().toLowerCase();
            if (text.equals("y") || text.equals("yes")) {
                return true;
            }
            if (text.equals("n") || text.equals("no")) {
                return false;
            }
            System.out.print("Please answer y or n: ");
        }
    }

    /** Reads a value or presses Enter to keep the current one. */
    private String readOptionalText(Scanner in, String label, String current) {
        while (true) {
            System.out.print(label + " [" + current + "]: ");
            String text = in.nextLine().trim();
            if (text.isEmpty()) {
                return current;
            }
            if (text.contains("|")) {
                System.out.println("The '|' character is not allowed.");
            } else {
                return text;
            }
        }
    }

    /** Reads a non-negative number or Enter to keep the current one. */
    private int readOptionalInt(Scanner in, String label, int current) {
        while (true) {
            System.out.print(label + " [" + current + "]: ");
            String text = in.nextLine().trim();
            if (text.isEmpty()) {
                return current;
            }
            try {
                int value = Integer.parseInt(text);
                if (value >= 0) {
                    return value;
                }
                System.out.println("Please enter a number of 0 or more.");
            } catch (NumberFormatException e) {
                System.out.println("Please enter a whole number, or press Enter to keep "
                        + current + ".");
            }
        }
    }

    /** Next free member id, continuing the M001 sequence. */
    private String nextMemberId(DataStore store) {
        int max = 0;
        Member[] members = store.getAllMembers();
        for (int i = 0; i < members.length; i++) {
            String id = members[i].getId();
            if (id.startsWith("M") && id.length() > 1) {
                try {
                    max = Math.max(max, Integer.parseInt(id.substring(1)));
                } catch (NumberFormatException e) {
                    // non-numeric suffix; skip
                }
            }
        }
        return String.format("M%03d", max + 1);
    }

    /** Next free club id, continuing the 01, 02 ... sequence. */
    private String nextClubId(DataStore store) {
        int max = 0;
        Club[] clubs = store.getAllClubs();
        for (int i = 0; i < clubs.length; i++) {
            try {
                max = Math.max(max, Integer.parseInt(clubs[i].getId()));
            } catch (NumberFormatException e) {
                // non-numeric id; skip
            }
        }
        return String.format("%02d", max + 1);
    }

    /** Next free event id, continuing the E01 sequence. */
    private String nextEventId(DataStore store) {
        int max = 0;
        Event[] events = store.getAllEvents();
        for (int i = 0; i < events.length; i++) {
            String id = events[i].getId();
            if (id.startsWith("E") && id.length() > 1) {
                try {
                    max = Math.max(max, Integer.parseInt(id.substring(1)));
                } catch (NumberFormatException e) {
                    // non-numeric suffix; skip
                }
            }
        }
        return String.format("E%02d", max + 1);
    }
}
