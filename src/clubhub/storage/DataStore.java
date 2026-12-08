package clubhub.storage;

import clubhub.model.Admin;
import clubhub.model.Attendance;
import clubhub.model.Club;
import clubhub.model.Event;
import clubhub.model.Member;
import clubhub.model.Membership;
import clubhub.model.Registration;
import clubhub.model.Student;
import clubhub.model.User;

/**
 * In-memory data store for ClubHub.
 *
 * Strictly stores all domain objects in plain fixed-capacity Java arrays paired
 * with a separate int counter per array (no ArrayList, LinkedList, or HashMap).
 * All searching, filtering, inserting, and deleting operations use explicit loops.
 */
public class DataStore {
    private static final int MAX_USERS = 300;
    private static final int MAX_CLUBS = 100;
    private static final int MAX_MEMBERS = 250;
    private static final int MAX_EVENTS = 250;
    private static final int MAX_MEMBERSHIPS = 600;
    private static final int MAX_REGISTRATIONS = 600;
    private static final int MAX_ATTENDANCE = 1200;

    private final User[] users = new User[MAX_USERS];
    private int userCount = 0;

    private final Club[] clubs = new Club[MAX_CLUBS];
    private int clubCount = 0;
    private int maxClubSeq = 0;

    private final Member[] members = new Member[MAX_MEMBERS];
    private int memberCount = 0;
    private int maxMemberSeq = 0;

    private final Event[] events = new Event[MAX_EVENTS];
    private int eventCount = 0;
    private int maxEventSeq = 0;

    private final Membership[] memberships = new Membership[MAX_MEMBERSHIPS];
    private int membershipCount = 0;

    private final Registration[] registrations = new Registration[MAX_REGISTRATIONS];
    private int registrationCount = 0;

    private final Attendance[] attendance = new Attendance[MAX_ATTENDANCE];
    private int attendanceCount = 0;

    /**
     * Populates realistic UM campus seed data on first run so both student and
     * admin workflows (including expiring-soon and expired member scenarios) can
     * be demonstrated immediately.
     */
    public void seed() {
        if (userCount > 0) {
            return;
        }
        addUser(new Student("student", "1234", "M001"));
        addUser(new Student("aisyah", "2345", "M002"));
        addUser(new Student("weijian", "3456", "M003"));
        addUser(new Student("arjun", "5678", "M004"));
        addUser(new Admin("admin", "4321", "-"));

        addMember(new Member("M001", "Nurul Izzah", "izzah@siswa.um.edu.my", 165, "2027-12-31"));
        addMember(new Member("M002", "Aisyah Rahman", "aisyah@siswa.um.edu.my", 85, "2026-12-28"));
        addMember(new Member("M003", "Lim Wei Jian", "weijian@siswa.um.edu.my", 35, "2027-06-30"));
        addMember(new Member("M004", "Arjun Nair", "arjun@siswa.um.edu.my", 110, "2026-11-15"));

        addClub(new Club("01", "UM Chess Society", "Strategy",
                "Weekly classical and blitz matches, tactical study circles, and inter-varsity leagues.", 2, 80));
        addClub(new Club("02", "Computer Science Society", "Technology",
                "Student-run coding and software guild hosting hackathons, AI & open-source sprints, and systems workshops.", 3, 120));
        addClub(new Club("03", "Varsity Athletics Collective", "Athletics",
                "Track sessions, weekend trail runs around Varsity Lake, and inter-college tournaments.", 2, 150));
        addClub(new Club("04", "Visual Arts & Print Studio", "Arts",
                "Editorial zines, screen printing, campus exhibitions, and documentary photography walks.", 1, 45));
        addClub(new Club("05", "Malaya Chamber Ensemble", "Music",
                "Acoustic ensemble rehearsals, indie showcases, and semester recitals at DTC.", 1, 60));
        addClub(new Club("06", "Green Campus Initiative", "Sustainability",
                "Zero-waste drives, urban composting, and SDG community outreach across Klang Valley.", 1, 90));

        addEvent(new Event("E01", "01", "Malaya Rapid Chess Open", "2026-12-06",
                "Dewan Kuliah 1, FSKTM", 40, 2, 15));
        addEvent(new Event("E02", "02", "Git & Open-Source Sprint", "2026-12-07",
                "MM2 Lab, FSKTM", 60, 2, 20));
        addEvent(new Event("E03", "02", "Winter Campus Hackathon", "2026-12-18",
                "MM1 Lab, FSKTM", 80, 3, 30));
        addEvent(new Event("E04", "03", "Varsity Lake Sunrise 5K", "2026-12-21",
                "Varsity Lake Pavilion", 100, 1, 15));
        addEvent(new Event("E05", "04", "Student Zine & Print Fair", "2026-12-26",
                "Kompleks Perdana Siswa", 35, 1, 10));
        addEvent(new Event("E06", "06", "Zero-Waste Campus Audit", "2026-12-29",
                "DTC Courtyard", 50, 1, 20));

        addMembership(new Membership("M001", "01"));
        addMembership(new Membership("M001", "02"));
        addMembership(new Membership("M001", "06"));
        addMembership(new Membership("M002", "02"));
        addMembership(new Membership("M002", "04"));
        addMembership(new Membership("M003", "02"));
        addMembership(new Membership("M003", "03"));
        addMembership(new Membership("M003", "05"));
        addMembership(new Membership("M004", "01"));
        addMembership(new Membership("M004", "03"));

        addRegistration(new Registration("M001", "E01"));
        addRegistration(new Registration("M003", "E01"));
        addRegistration(new Registration("M002", "E02"));
        addRegistration(new Registration("M001", "E02"));
        addRegistration(new Registration("M001", "E03"));
        addRegistration(new Registration("M002", "E03"));
        addRegistration(new Registration("M003", "E03"));
        addRegistration(new Registration("M003", "E04"));
        addRegistration(new Registration("M002", "E05"));
        addRegistration(new Registration("M001", "E06"));

        addAttendance(new Attendance("M001", "E01", "2026-12-06"));
        addAttendance(new Attendance("M002", "E02", "2026-12-07"));
    }

    /** Shifts elements left after index and clears the trailing slot. */
    private static void removeAt(Object[] array, int count, int index) {
        for (int i = index; i < count - 1; i++) {
            array[i] = array[i + 1];
        }
        array[count - 1] = null;
    }

    // ---------- Users ----------

    public User[] getAllUsers() {
        User[] copy = new User[userCount];
        for (int i = 0; i < userCount; i++) {
            copy[i] = users[i];
        }
        return copy;
    }

    public User findUser(String username) {
        for (int i = 0; i < userCount; i++) {
            if (users[i].getUsername().equalsIgnoreCase(username)) {
                return users[i];
            }
        }
        return null;
    }

    public boolean canAddUser() {
        return userCount < users.length;
    }

    public boolean addUser(User user) {
        if (userCount >= users.length) {
            return false;
        }
        users[userCount] = user;
        userCount++;
        return true;
    }

    public void deleteUserByMemberId(String memberId) {
        int i = 0;
        while (i < userCount) {
            if (users[i].getMemberId().equals(memberId)) {
                removeAt(users, userCount, i);
                userCount--;
            } else {
                i++;
            }
        }
    }

    // ---------- Clubs ----------

    public int getClubCount() {
        return clubCount;
    }

    public Club[] getAllClubs() {
        Club[] copy = new Club[clubCount];
        for (int i = 0; i < clubCount; i++) {
            copy[i] = clubs[i];
        }
        return copy;
    }

    public Club findClub(String id) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getId().equalsIgnoreCase(id)) {
                return clubs[i];
            }
        }
        return null;
    }

    public Club findClubByName(String name) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getName().equalsIgnoreCase(name)) {
                return clubs[i];
            }
        }
        return null;
    }

    public boolean addClub(Club club) {
        if (clubCount >= clubs.length) {
            return false;
        }
        clubs[clubCount] = club;
        clubCount++;
        try {
            int num = Integer.parseInt(club.getId());
            if (num > maxClubSeq) {
                maxClubSeq = num;
            }
        } catch (NumberFormatException ignored) {
            // ignore non-numeric legacy IDs
        }
        return true;
    }

    /** Searches clubs by keyword across name, category, or description. */
    public Club[] searchClubs(String term) {
        String needle = term.toLowerCase();
        int matches = 0;
        for (int i = 0; i < clubCount; i++) {
            if (matchesClub(clubs[i], needle)) {
                matches++;
            }
        }
        Club[] result = new Club[matches];
        int pos = 0;
        for (int i = 0; i < clubCount; i++) {
            if (matchesClub(clubs[i], needle)) {
                result[pos] = clubs[i];
                pos++;
            }
        }
        return result;
    }

    private static boolean matchesClub(Club c, String needle) {
        return c.getName().toLowerCase().contains(needle)
                || c.getCategory().toLowerCase().contains(needle)
                || c.getDescription().toLowerCase().contains(needle);
    }

    public boolean deleteClub(String clubId) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getId().equalsIgnoreCase(clubId)) {
                removeAt(clubs, clubCount, i);
                clubCount--;
                return true;
            }
        }
        return false;
    }

    public String nextClubId() {
        maxClubSeq++;
        return String.format("%02d", maxClubSeq);
    }

    // ---------- Members ----------

    public int getMemberCount() {
        return memberCount;
    }

    public Member[] getAllMembers() {
        Member[] copy = new Member[memberCount];
        for (int i = 0; i < memberCount; i++) {
            copy[i] = members[i];
        }
        return copy;
    }

    public Member findMember(String id) {
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getId().equalsIgnoreCase(id)) {
                return members[i];
            }
        }
        return null;
    }

    public Member findMemberByEmail(String email) {
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getEmail().equalsIgnoreCase(email)) {
                return members[i];
            }
        }
        return null;
    }

    public Member[] searchMembers(String term) {
        String needle = term.toLowerCase();
        int matches = 0;
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getName().toLowerCase().contains(needle)
                    || members[i].getEmail().toLowerCase().contains(needle)
                    || members[i].getId().toLowerCase().contains(needle)) {
                matches++;
            }
        }
        Member[] result = new Member[matches];
        int pos = 0;
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getName().toLowerCase().contains(needle)
                    || members[i].getEmail().toLowerCase().contains(needle)
                    || members[i].getId().toLowerCase().contains(needle)) {
                result[pos] = members[i];
                pos++;
            }
        }
        return result;
    }

    public boolean canAddMember() {
        return memberCount < members.length;
    }

    public boolean addMember(Member member) {
        if (memberCount >= members.length) {
            return false;
        }
        members[memberCount] = member;
        memberCount++;
        String id = member.getId();
        if (id.startsWith("M") && id.length() > 1) {
            try {
                int num = Integer.parseInt(id.substring(1));
                if (num > maxMemberSeq) {
                    maxMemberSeq = num;
                }
            } catch (NumberFormatException ignored) {
                // ignore non-numeric suffix
            }
        }
        return true;
    }

    public boolean deleteMember(String memberId) {
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getId().equalsIgnoreCase(memberId)) {
                removeAt(members, memberCount, i);
                memberCount--;
                return true;
            }
        }
        return false;
    }

    public String nextMemberId() {
        maxMemberSeq++;
        return String.format("M%03d", maxMemberSeq);
    }

    // ---------- Events ----------

    public int getEventCount() {
        return eventCount;
    }

    public Event[] getAllEvents() {
        Event[] copy = new Event[eventCount];
        for (int i = 0; i < eventCount; i++) {
            copy[i] = events[i];
        }
        return copy;
    }

    public Event findEvent(String id) {
        for (int i = 0; i < eventCount; i++) {
            if (events[i].getId().equalsIgnoreCase(id)) {
                return events[i];
            }
        }
        return null;
    }

    public Event[] getUpcomingEvents(String today) {
        int matches = 0;
        for (int i = 0; i < eventCount; i++) {
            if (events[i].isUpcoming(today)) {
                matches++;
            }
        }
        Event[] result = new Event[matches];
        int pos = 0;
        for (int i = 0; i < eventCount; i++) {
            if (events[i].isUpcoming(today)) {
                result[pos] = events[i];
                pos++;
            }
        }
        return result;
    }

    public boolean addEvent(Event event) {
        if (eventCount >= events.length) {
            return false;
        }
        events[eventCount] = event;
        eventCount++;
        String id = event.getId();
        if (id.startsWith("E") && id.length() > 1) {
            try {
                int num = Integer.parseInt(id.substring(1));
                if (num > maxEventSeq) {
                    maxEventSeq = num;
                }
            } catch (NumberFormatException ignored) {
                // ignore non-numeric suffix
            }
        }
        return true;
    }

    public boolean deleteEvent(String eventId) {
        for (int i = 0; i < eventCount; i++) {
            if (events[i].getId().equalsIgnoreCase(eventId)) {
                removeAt(events, eventCount, i);
                eventCount--;
                return true;
            }
        }
        return false;
    }

    public String nextEventId() {
        maxEventSeq++;
        return String.format("E%02d", maxEventSeq);
    }

    // ---------- Memberships ----------

    public int getMembershipCount() {
        return membershipCount;
    }

    public Membership[] getAllMemberships() {
        Membership[] copy = new Membership[membershipCount];
        for (int i = 0; i < membershipCount; i++) {
            copy[i] = memberships[i];
        }
        return copy;
    }

    public boolean addMembership(Membership membership) {
        if (membershipCount >= memberships.length) {
            return false;
        }
        memberships[membershipCount] = membership;
        membershipCount++;
        return true;
    }

    public boolean isMemberOf(String memberId, String clubId) {
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equalsIgnoreCase(memberId)
                    && memberships[i].getClubId().equalsIgnoreCase(clubId)) {
                return true;
            }
        }
        return false;
    }

    public Club[] getClubsOfMember(String memberId) {
        int matches = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equalsIgnoreCase(memberId)) {
                Club c = findClub(memberships[i].getClubId());
                if (c != null) {
                    matches++;
                }
            }
        }
        Club[] result = new Club[matches];
        int pos = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equalsIgnoreCase(memberId)) {
                Club c = findClub(memberships[i].getClubId());
                if (c != null) {
                    result[pos] = c;
                    pos++;
                }
            }
        }
        return result;
    }

    public Member[] getMembersOfClub(String clubId) {
        int matches = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getClubId().equalsIgnoreCase(clubId)) {
                Member m = findMember(memberships[i].getMemberId());
                if (m != null) {
                    matches++;
                }
            }
        }
        Member[] result = new Member[matches];
        int pos = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getClubId().equalsIgnoreCase(clubId)) {
                Member m = findMember(memberships[i].getMemberId());
                if (m != null) {
                    result[pos] = m;
                    pos++;
                }
            }
        }
        return result;
    }

    public boolean deleteMembership(String memberId, String clubId) {
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equalsIgnoreCase(memberId)
                    && memberships[i].getClubId().equalsIgnoreCase(clubId)) {
                removeAt(memberships, membershipCount, i);
                membershipCount--;
                return true;
            }
        }
        return false;
    }

    public void deleteMembershipsByMember(String memberId) {
        int i = 0;
        while (i < membershipCount) {
            if (memberships[i].getMemberId().equalsIgnoreCase(memberId)) {
                Club club = findClub(memberships[i].getClubId());
                if (club != null) {
                    club.removeMember();
                }
                removeAt(memberships, membershipCount, i);
                membershipCount--;
            } else {
                i++;
            }
        }
    }

    public void deleteMembershipsByClub(String clubId) {
        int i = 0;
        while (i < membershipCount) {
            if (memberships[i].getClubId().equalsIgnoreCase(clubId)) {
                removeAt(memberships, membershipCount, i);
                membershipCount--;
            } else {
                i++;
            }
        }
    }

    // ---------- Registrations ----------

    public int getRegistrationCount() {
        return registrationCount;
    }

    public Registration[] getAllRegistrations() {
        Registration[] copy = new Registration[registrationCount];
        for (int i = 0; i < registrationCount; i++) {
            copy[i] = registrations[i];
        }
        return copy;
    }

    public boolean addRegistration(Registration registration) {
        if (registrationCount >= registrations.length) {
            return false;
        }
        registrations[registrationCount] = registration;
        registrationCount++;
        return true;
    }

    public boolean isRegistered(String memberId, String eventId) {
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equalsIgnoreCase(memberId)
                    && registrations[i].getEventId().equalsIgnoreCase(eventId)) {
                return true;
            }
        }
        return false;
    }

    public Event[] getRegisteredEvents(String memberId) {
        int matches = 0;
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equalsIgnoreCase(memberId)) {
                Event e = findEvent(registrations[i].getEventId());
                if (e != null) {
                    matches++;
                }
            }
        }
        Event[] result = new Event[matches];
        int pos = 0;
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equalsIgnoreCase(memberId)) {
                Event e = findEvent(registrations[i].getEventId());
                if (e != null) {
                    result[pos] = e;
                    pos++;
                }
            }
        }
        return result;
    }

    public boolean deleteRegistration(String memberId, String eventId) {
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equalsIgnoreCase(memberId)
                    && registrations[i].getEventId().equalsIgnoreCase(eventId)) {
                removeAt(registrations, registrationCount, i);
                registrationCount--;
                return true;
            }
        }
        return false;
    }

    public void deleteRegistrationsByMember(String memberId) {
        int i = 0;
        while (i < registrationCount) {
            if (registrations[i].getMemberId().equalsIgnoreCase(memberId)) {
                Event ev = findEvent(registrations[i].getEventId());
                if (ev != null) {
                    ev.removeRegistration();
                }
                removeAt(registrations, registrationCount, i);
                registrationCount--;
            } else {
                i++;
            }
        }
    }

    public void deleteRegistrationsByEvent(String eventId) {
        int i = 0;
        while (i < registrationCount) {
            if (registrations[i].getEventId().equalsIgnoreCase(eventId)) {
                removeAt(registrations, registrationCount, i);
                registrationCount--;
            } else {
                i++;
            }
        }
    }

    // ---------- Attendance ----------

    public int getAttendanceCount() {
        return attendanceCount;
    }

    public Attendance[] getAllAttendance() {
        Attendance[] copy = new Attendance[attendanceCount];
        for (int i = 0; i < attendanceCount; i++) {
            copy[i] = attendance[i];
        }
        return copy;
    }

    public boolean addAttendance(Attendance record) {
        if (attendanceCount >= attendance.length) {
            return false;
        }
        attendance[attendanceCount] = record;
        attendanceCount++;
        return true;
    }

    public boolean hasAttended(String memberId, String eventId) {
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equalsIgnoreCase(memberId)
                    && attendance[i].getEventId().equalsIgnoreCase(eventId)) {
                return true;
            }
        }
        return false;
    }

    public Attendance[] getAttendanceOfMember(String memberId) {
        int matches = 0;
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equalsIgnoreCase(memberId)) {
                matches++;
            }
        }
        Attendance[] result = new Attendance[matches];
        int pos = 0;
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equalsIgnoreCase(memberId)) {
                result[pos] = attendance[i];
                pos++;
            }
        }
        return result;
    }

    public void deleteAttendanceByMember(String memberId) {
        int i = 0;
        while (i < attendanceCount) {
            if (attendance[i].getMemberId().equalsIgnoreCase(memberId)) {
                removeAt(attendance, attendanceCount, i);
                attendanceCount--;
            } else {
                i++;
            }
        }
    }

    public void deleteAttendanceByEvent(String eventId) {
        int i = 0;
        while (i < attendanceCount) {
            if (attendance[i].getEventId().equalsIgnoreCase(eventId)) {
                removeAt(attendance, attendanceCount, i);
                attendanceCount--;
            } else {
                i++;
            }
        }
    }

    /**
     * Reconciles cached memberCount and regCount fields against persisted
     * memberships and registrations after loading files, pruning dangling or
     * duplicate junction records.
     */
    public void reconcileCounts() {
        int mIdx = 0;
        while (mIdx < membershipCount) {
            Membership cur = memberships[mIdx];
            boolean valid = findMember(cur.getMemberId()) != null && findClub(cur.getClubId()) != null;
            boolean duplicate = false;
            for (int j = 0; j < mIdx; j++) {
                if (memberships[j].getMemberId().equalsIgnoreCase(cur.getMemberId())
                        && memberships[j].getClubId().equalsIgnoreCase(cur.getClubId())) {
                    duplicate = true;
                    break;
                }
            }
            if (!valid || duplicate) {
                removeAt(memberships, membershipCount, mIdx);
                membershipCount--;
            } else {
                mIdx++;
            }
        }

        int rIdx = 0;
        while (rIdx < registrationCount) {
            Registration cur = registrations[rIdx];
            boolean valid = findMember(cur.getMemberId()) != null && findEvent(cur.getEventId()) != null;
            boolean duplicate = false;
            for (int j = 0; j < rIdx; j++) {
                if (registrations[j].getMemberId().equalsIgnoreCase(cur.getMemberId())
                        && registrations[j].getEventId().equalsIgnoreCase(cur.getEventId())) {
                    duplicate = true;
                    break;
                }
            }
            if (!valid || duplicate) {
                removeAt(registrations, registrationCount, rIdx);
                registrationCount--;
            } else {
                rIdx++;
            }
        }

        for (int i = 0; i < clubCount; i++) {
            int enrolled = 0;
            for (int j = 0; j < membershipCount; j++) {
                if (memberships[j].getClubId().equalsIgnoreCase(clubs[i].getId())) {
                    enrolled++;
                }
            }
            clubs[i].setMemberCount(enrolled);
        }

        for (int i = 0; i < eventCount; i++) {
            int regs = 0;
            for (int j = 0; j < registrationCount; j++) {
                if (registrations[j].getEventId().equalsIgnoreCase(events[i].getId())) {
                    regs++;
                }
            }
            events[i].setRegCount(regs);
        }
    }
}
