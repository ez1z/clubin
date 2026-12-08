/**
 * In-memory store for all ClubHub records. Objects are kept in plain
 * Java arrays with a separate int counter per array (no collections).
 * Every operation below uses loops to search, add or delete.
 */
public class DataStore {
    // Fixed-capacity arrays; each has its own element counter.
    private User[] users = new User[100];
    private int userCount;
    private Club[] clubs = new Club[100];
    private int clubCount;
    private Member[] members = new Member[200];
    private int memberCount;
    private Event[] events = new Event[200];
    private int eventCount;
    private Membership[] memberships = new Membership[500];
    private int membershipCount;
    private Registration[] registrations = new Registration[500];
    private int registrationCount;
    private Attendance[] attendance = new Attendance[1000];
    private int attendanceCount;

    /**
     * Adds seed data on first run so the app is usable immediately,
     * matching the demo data of the ClubHub frontend.
     */
    public void seed() {
        if (userCount > 0) {
            return;
        }
        addUser(new Student("student", "1234", "M001"));
        addUser(new Admin("admin", "4321", "-"));
        addClub(new Club("01", "Chess Club", 1, 150));
        addClub(new Club("02", "Coding Club", 1, 100));
        addClub(new Club("03", "Sports Club", 1, 200));
        addClub(new Club("04", "Art Club", 0, 50));
        addClub(new Club("05", "Music Club", 1, 120));
        addMember(new Member("M001", "Demo Student", "student@example.com", 1250, "2027-12-31"));
        addMember(new Member("M002", "Aisyah Rahman", "aisyah@example.com", 60, "2027-06-30"));
        addMember(new Member("M003", "Lim Wei Jian", "wj.lim@example.com", 35, "2027-03-31"));
        addEvent(new Event("E01", "01", "Tournament", "2026-12-22", "Hall A", 50, 0, 10));
        addEvent(new Event("E02", "02", "Hackathon", "2026-12-25", "Lab 1", 80, 0, 20));
        addEvent(new Event("E03", "03", "Match", "2026-12-28", "Field", 100, 0, 10));
        addEvent(new Event("E04", "04", "Exhibition", "2026-12-30", "Gallery", 30, 0, 10));
        addMembership(new Membership("M001", "01"));
        addMembership(new Membership("M001", "03"));
        addMembership(new Membership("M002", "02"));
        addMembership(new Membership("M003", "05"));
    }

    /** Removes a record at an index by shifting the elements after it left. */
    private static void removeAt(Object[] array, int count, int index) {
        for (int i = index; i < count - 1; i++) {
            array[i] = array[i + 1];
        }
        array[count - 1] = null;
    }

    // ---------- users ----------

    public User[] getAllUsers() {
        User[] result = new User[userCount];
        for (int i = 0; i < userCount; i++) {
            result[i] = users[i];
        }
        return result;
    }

    /** Finds a login account by username, or null. */
    public User findUser(String username) {
        for (int i = 0; i < userCount; i++) {
            if (users[i].getUsername().equals(username)) {
                return users[i];
            }
        }
        return null;
    }

    public void addUser(User user) {
        if (userCount < users.length) {
            users[userCount] = user;
            userCount++;
        }
    }

    // ---------- clubs ----------

    /** Finds a club by id, or null. */
    public Club findClub(String id) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getId().equals(id)) {
                return clubs[i];
            }
        }
        return null;
    }

    /** Finds a club by name (case-insensitive), or null. */
    public Club findClubByName(String name) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getName().equalsIgnoreCase(name)) {
                return clubs[i];
            }
        }
        return null;
    }

    /** All clubs as a plain array trimmed to the element counter. */
    public Club[] getAllClubs() {
        Club[] result = new Club[clubCount];
        for (int i = 0; i < clubCount; i++) {
            result[i] = clubs[i];
        }
        return result;
    }

    public void addClub(Club club) {
        if (clubCount < clubs.length) {
            clubs[clubCount] = club;
            clubCount++;
        }
    }

    /** Deletes a club and its memberships. Returns true when the club existed. */
    public boolean deleteClub(String id) {
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getId().equals(id)) {
                removeAt(clubs, clubCount, i);
                clubCount--;
                deleteMembershipsOfClub(id);
                return true;
            }
        }
        return false;
    }

    /** Counts clubs whose name contains the search term (case-insensitive). */
    public int countClubsMatching(String term) {
        int count = 0;
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getName().toLowerCase().contains(term.toLowerCase())) {
                count++;
            }
        }
        return count;
    }

    /** Collects clubs whose name contains the search term. */
    public Club[] searchClubs(String term) {
        Club[] result = new Club[countClubsMatching(term)];
        int found = 0;
        for (int i = 0; i < clubCount; i++) {
            if (clubs[i].getName().toLowerCase().contains(term.toLowerCase())) {
                result[found] = clubs[i];
                found++;
            }
        }
        return result;
    }

    // ---------- members ----------

    /** Finds a member by id, or null. */
    public Member findMember(String id) {
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getId().equals(id)) {
                return members[i];
            }
        }
        return null;
    }

    public Member[] getAllMembers() {
        Member[] result = new Member[memberCount];
        for (int i = 0; i < memberCount; i++) {
            result[i] = members[i];
        }
        return result;
    }

    public void addMember(Member member) {
        if (memberCount < members.length) {
            members[memberCount] = member;
            memberCount++;
        }
    }

    /** Deletes a member, their account, memberships, registrations and attendance. */
    public boolean deleteMember(String id) {
        int memberIndex = -1;
        for (int i = 0; i < memberCount; i++) {
            if (members[i].getId().equals(id)) {
                memberIndex = i;
                break;
            }
        }
        if (memberIndex < 0) {
            return false;
        }
        removeAt(members, memberCount, memberIndex);
        memberCount--;
        for (int i = attendanceCount - 1; i >= 0; i--) {
            if (attendance[i].getMemberId().equals(id)) {
                removeAt(attendance, attendanceCount, i);
                attendanceCount--;
            }
        }
        for (int i = registrationCount - 1; i >= 0; i--) {
            if (registrations[i].getMemberId().equals(id)) {
                removeAt(registrations, registrationCount, i);
                registrationCount--;
            }
        }
        deleteMembershipsOfMember(id);
        deleteUserOfMember(id);
        return true;
    }

    /** Deletes the login account bound to a member id. */
    private void deleteUserOfMember(String memberId) {
        for (int i = 0; i < userCount; i++) {
            if (users[i] instanceof Student && users[i].getMemberId().equals(memberId)) {
                removeAt(users, userCount, i);
                userCount--;
                return;
            }
        }
    }

    // ---------- events ----------

    /** Finds an event by id, or null. */
    public Event findEvent(String id) {
        for (int i = 0; i < eventCount; i++) {
            if (events[i].getId().equals(id)) {
                return events[i];
            }
        }
        return null;
    }

    public Event[] getAllEvents() {
        Event[] result = new Event[eventCount];
        for (int i = 0; i < eventCount; i++) {
            result[i] = events[i];
        }
        return result;
    }

    public void addEvent(Event event) {
        if (eventCount < events.length) {
            events[eventCount] = event;
            eventCount++;
        }
    }

    /** Deletes an event and its registrations. Returns true when the event existed. */
    public boolean deleteEvent(String id) {
        for (int i = 0; i < eventCount; i++) {
            if (events[i].getId().equals(id)) {
                removeAt(events, eventCount, i);
                eventCount--;
                for (int j = registrationCount - 1; j >= 0; j--) {
                    if (registrations[j].getEventId().equals(id)) {
                        removeAt(registrations, registrationCount, j);
                        registrationCount--;
                    }
                }
                return true;
            }
        }
        return false;
    }

    /** True when the member already checked in for the event. */
    public boolean hasAttended(String memberId, String eventId) {
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equals(memberId)
                    && attendance[i].getEventId().equals(eventId)) {
                return true;
            }
        }
        return false;
    }

    /** True when the member already registered for the event. */
    public boolean isRegistered(String memberId, String eventId) {
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equals(memberId)
                    && registrations[i].getEventId().equals(eventId)) {
                return true;
            }
        }
        return false;
    }

    /** All attendance records of one member, oldest first. */
    public Attendance[] getAttendanceOfMember(String memberId) {
        int found = 0;
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equals(memberId)) {
                found++;
            }
        }
        Attendance[] result = new Attendance[found];
        int pos = 0;
        for (int i = 0; i < attendanceCount; i++) {
            if (attendance[i].getMemberId().equals(memberId)) {
                result[pos] = attendance[i];
                pos++;
            }
        }
        return result;
    }

    public void addAttendance(Attendance record) {
        if (attendanceCount < attendance.length) {
            attendance[attendanceCount] = record;
            attendanceCount++;
        }
    }

    // ---------- memberships ----------

    public Membership[] getAllMemberships() {
        Membership[] result = new Membership[membershipCount];
        for (int i = 0; i < membershipCount; i++) {
            result[i] = memberships[i];
        }
        return result;
    }

    /** True when the member belongs to the club. */
    public boolean isMemberOf(String memberId, String clubId) {
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equals(memberId)
                    && memberships[i].getClubId().equals(clubId)) {
                return true;
            }
        }
        return false;
    }

    public void addMembership(Membership membership) {
        if (membershipCount < memberships.length) {
            memberships[membershipCount] = membership;
            membershipCount++;
        }
    }

    /** Removes one member's membership of a club. Returns true when it existed. */
    public boolean removeMembership(String memberId, String clubId) {
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equals(memberId)
                    && memberships[i].getClubId().equals(clubId)) {
                removeAt(memberships, membershipCount, i);
                membershipCount--;
                return true;
            }
        }
        return false;
    }

    private void deleteMembershipsOfClub(String clubId) {
        for (int i = membershipCount - 1; i >= 0; i--) {
            if (memberships[i].getClubId().equals(clubId)) {
                removeAt(memberships, membershipCount, i);
                membershipCount--;
            }
        }
    }

    private void deleteMembershipsOfMember(String memberId) {
        for (int i = membershipCount - 1; i >= 0; i--) {
            if (memberships[i].getMemberId().equals(memberId)) {
                removeAt(memberships, membershipCount, i);
                membershipCount--;
            }
        }
    }

    /** All clubs the member has joined. */
    public Club[] getClubsOfMember(String memberId) {
        int found = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equals(memberId)) {
                found++;
            }
        }
        Club[] result = new Club[found];
        int pos = 0;
        for (int i = 0; i < membershipCount; i++) {
            if (memberships[i].getMemberId().equals(memberId)) {
                result[pos] = findClub(memberships[i].getClubId());
                pos++;
            }
        }
        return result;
    }

    // ---------- registrations ----------

    public Registration[] getAllRegistrations() {
        Registration[] result = new Registration[registrationCount];
        for (int i = 0; i < registrationCount; i++) {
            result[i] = registrations[i];
        }
        return result;
    }

    /** Registers a member for an event (guard checks are done by the caller). */
    public void addRegistration(Registration registration) {
        if (registrationCount < registrations.length) {
            registrations[registrationCount] = registration;
            registrationCount++;
        }
    }

    /** Cancels one member's registration for an event. Returns true when it existed. */
    public boolean removeRegistration(String memberId, String eventId) {
        for (int i = 0; i < registrationCount; i++) {
            if (registrations[i].getMemberId().equals(memberId)
                    && registrations[i].getEventId().equals(eventId)) {
                removeAt(registrations, registrationCount, i);
                registrationCount--;
                return true;
            }
        }
        return false;
    }

    public Attendance[] getAllAttendance() {
        Attendance[] result = new Attendance[attendanceCount];
        for (int i = 0; i < attendanceCount; i++) {
            result[i] = attendance[i];
        }
        return result;
    }

    // ---------- counters ----------

    public int getUserCount() {
        return userCount;
    }

    public int getClubCount() {
        return clubCount;
    }

    public int getMemberCount() {
        return memberCount;
    }

    public int getEventCount() {
        return eventCount;
    }

    public int getMembershipCount() {
        return membershipCount;
    }

    public int getRegistrationCount() {
        return registrationCount;
    }

    public int getAttendanceCount() {
        return attendanceCount;
    }
}
