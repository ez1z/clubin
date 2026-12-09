package service;

import exception.BusinessRuleException;
import model.Attendance;
import model.Club;
import model.Event;
import model.Member;
import model.Membership;
import model.Registration;
import model.Student;
import storage.DataStore;
import storage.FileManager;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/**
 * Centralises all ClubHub business rules (membership eligibility, capacity
 * limits, duplicate checks, attendance check-in, loyalty points, and cascading
 * deletes). Throws {@link BusinessRuleException} on any rule violation so the
 * console UI can show clean messages without duplicating validation logic.
 */
public class ClubService {

    /** Joins a member to a club after verifying expiry, duplicate, and capacity rules. */
    public void joinClub(DataStore store, String memberId, String clubId)
            throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("No member profile is linked to this account.");
        }
        Club club = store.findClub(clubId);
        if (club == null) {
            throw new BusinessRuleException("Club '" + clubId + "' was not found.");
        }
        String today = FileManager.today();
        if (member.isExpired(today)) {
            throw new BusinessRuleException("Membership expired on " + member.getExpiry()
                    + ". Please ask an admin to renew it before joining clubs.");
        }
        if (store.isMemberOf(member.getId(), club.getId())) {
            throw new BusinessRuleException("You are already a member of " + club.getName() + ".");
        }
        if (club.isFull()) {
            throw new BusinessRuleException(club.getName() + " is currently full ("
                    + club.getMemberCount() + "/" + club.getCapacity() + ").");
        }
        if (!store.addMembership(new Membership(member.getId(), club.getId()))) {
            throw new BusinessRuleException("Membership storage capacity reached.");
        }
        club.addMember();
    }

    /** Removes a member from a club and updates the club's member count. */
    public void leaveClub(DataStore store, String memberId, String clubId)
            throws BusinessRuleException {
        Club club = store.findClub(clubId);
        if (club == null) {
            throw new BusinessRuleException("Club '" + clubId + "' was not found.");
        }
        if (!store.deleteMembership(memberId, club.getId())) {
            throw new BusinessRuleException("Member " + memberId + " is not in " + club.getName() + ".");
        }
        club.removeMember();
    }

    /** Registers a member for an upcoming event after enforcing all business rules. */
    public void registerForEvent(DataStore store, String memberId, String eventId)
            throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("No member profile is linked to this account.");
        }
        Event event = store.findEvent(eventId);
        if (event == null) {
            throw new BusinessRuleException("Event '" + eventId + "' was not found.");
        }
        String today = FileManager.today();
        if (member.isExpired(today)) {
            throw new BusinessRuleException("Membership expired on " + member.getExpiry()
                    + ". Renew your membership before registering for events.");
        }
        if (!event.isUpcoming(today)) {
            throw new BusinessRuleException("Event '" + event.getName() + "' has already passed.");
        }
        if (store.isRegistered(member.getId(), event.getId())) {
            throw new BusinessRuleException("You are already registered for " + event.getName() + ".");
        }
        if (event.isFull()) {
            throw new BusinessRuleException(event.getName() + " is full ("
                    + event.getRegCount() + "/" + event.getCapacity() + ").");
        }
        if (!store.addRegistration(new Registration(member.getId(), event.getId()))) {
            throw new BusinessRuleException("Registration storage capacity reached.");
        }
        event.addRegistration();
    }

    /** Cancels an existing event RSVP before attendance check-in has occurred. */
    public void cancelRegistration(DataStore store, String memberId, String eventId)
            throws BusinessRuleException {
        Event event = store.findEvent(eventId);
        if (event == null) {
            throw new BusinessRuleException("Event '" + eventId + "' was not found.");
        }
        if (!store.isRegistered(memberId, event.getId())) {
            throw new BusinessRuleException("You are not registered for " + event.getName() + ".");
        }
        if (store.hasAttended(memberId, event.getId())) {
            throw new BusinessRuleException("Cannot cancel RSVP for " + event.getName()
                    + " after attendance check-in has been verified.");
        }
        store.deleteRegistration(memberId, event.getId());
        event.removeRegistration();
    }

    /**
     * Checks a member into an event: member must exist, hold an active membership,
     * be registered, and not already checked in. Awards event loyalty points.
     *
     * @return the updated Member record
     */
    public Member checkInMember(DataStore store, String memberId, String eventId)
            throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("Member '" + memberId + "' was not found.");
        }
        Event event = store.findEvent(eventId);
        if (event == null) {
            throw new BusinessRuleException("Event '" + eventId + "' was not found.");
        }
        String today = FileManager.today();
        if (event.getDate().compareTo(today) > 0) {
            throw new BusinessRuleException("Check-in for " + event.getName()
                    + " opens on the event date (" + event.getDate() + ").");
        }
        if (member.isExpired(today)) {
            throw new BusinessRuleException(member.getName() + "'s membership expired on "
                    + member.getExpiry() + ". Renew before check-in.");
        }
        if (!store.isRegistered(member.getId(), event.getId())) {
            throw new BusinessRuleException(member.getName() + " is not registered for "
                    + event.getName() + ".");
        }
        if (store.hasAttended(member.getId(), event.getId())) {
            throw new BusinessRuleException(member.getName() + " has already checked in to "
                    + event.getName() + ".");
        }
        if (!store.addAttendance(new Attendance(member.getId(), event.getId(), today))) {
            throw new BusinessRuleException("Attendance storage capacity reached.");
        }
        member.addPoints(event.getPointsAwarded());
        return member;
    }

    /** Creates a new member and optionally links a student login account. */
    public Member addMember(DataStore store, String name, String email, int points,
                            String expiry, String username, String pin)
            throws BusinessRuleException {
        String cleanName = name == null ? "" : name.trim();
        String cleanEmail = email == null ? "" : email.trim();
        if (cleanName.isEmpty() || cleanEmail.isEmpty()) {
            throw new BusinessRuleException("Member name and email cannot be blank.");
        }
        if (points < 0) {
            throw new BusinessRuleException("Loyalty points cannot be negative.");
        }
        validateIsoDate(expiry, "Expiry date");
        if (store.findMemberByEmail(cleanEmail) != null) {
            throw new BusinessRuleException("A member with email '" + cleanEmail + "' already exists.");
        }
        if (!store.canAddMember()) {
            throw new BusinessRuleException("Member storage capacity reached.");
        }
        String cleanUser = username == null ? "" : username.trim();
        String cleanPin = pin == null ? "" : pin.trim();
        if (!cleanUser.isEmpty()) {
            if (!store.canAddUser()) {
                throw new BusinessRuleException("User login storage capacity reached.");
            }
            if (store.findUser(cleanUser) != null) {
                throw new BusinessRuleException("Username '" + cleanUser + "' is already taken.");
            }
            if (!isFourDigitPin(cleanPin)) {
                throw new BusinessRuleException("PIN must be a 4-digit number.");
            }
        }
        String id = store.nextMemberId();
        Member member = new Member(id, cleanName, cleanEmail, points, expiry.trim());
        store.addMember(member);
        if (!cleanUser.isEmpty()) {
            store.addUser(new Student(cleanUser, cleanPin, id));
        }
        return member;
    }

    /** Updates an existing member while enforcing unique email and valid fields. */
    public void updateMember(DataStore store, String memberId, String name, String email,
                             int points, String expiry) throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("Member '" + memberId + "' was not found.");
        }
        String cleanName = name == null ? "" : name.trim();
        String cleanEmail = email == null ? "" : email.trim();
        if (cleanName.isEmpty() || cleanEmail.isEmpty()) {
            throw new BusinessRuleException("Member name and email cannot be blank.");
        }
        if (points < 0) {
            throw new BusinessRuleException("Loyalty points cannot be negative.");
        }
        validateIsoDate(expiry, "Expiry date");
        Member dup = store.findMemberByEmail(cleanEmail);
        if (dup != null && !dup.getId().equalsIgnoreCase(member.getId())) {
            throw new BusinessRuleException("Another member already uses email '" + cleanEmail + "'.");
        }
        member.setName(cleanName);
        member.setEmail(cleanEmail);
        member.setPoints(points);
        member.setExpiry(expiry.trim());
    }

    /** Self-registers a new student account and linked Bronze member profile (1-year validity). */
    public Member registerStudent(DataStore store, String fullName, String email,
                                  String username, String pin) throws BusinessRuleException {
        String cleanName = fullName == null ? "" : fullName.trim();
        if (!isValidFullName(cleanName)) {
            throw new BusinessRuleException(
                    "Full name must be 2-60 characters, contain at least one letter, and exclude '|'.");
        }
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!isUmStudentEmail(cleanEmail)) {
            throw new BusinessRuleException(
                    "Please enter a valid UM student email ending in @siswa.um.edu.my.");
        }
        String cleanUser = username == null ? "" : username.trim();
        if (!isValidUsername(cleanUser)) {
            throw new BusinessRuleException(
                    "Username must be 3-20 characters, start with a letter, and use only letters, digits, or '_'.");
        }
        String cleanPin = pin == null ? "" : pin.trim();
        if (!isFourDigitPin(cleanPin)) {
            throw new BusinessRuleException("PIN must be a 4-digit number.");
        }
        if (isWeakPin(cleanPin)) {
            throw new BusinessRuleException("Please choose a stronger PIN (avoid 4 identical digits).");
        }
        String expiry = LocalDate.now().plusYears(1).toString();
        return addMember(store, cleanName, cleanEmail, 0, expiry, cleanUser, cleanPin);
    }

    public static boolean isFourDigitPin(String pin) {
        return pin != null && pin.length() == 4
                && Character.isDigit(pin.charAt(0))
                && Character.isDigit(pin.charAt(1))
                && Character.isDigit(pin.charAt(2))
                && Character.isDigit(pin.charAt(3));
    }

    /** Returns true when all 4 digits of a valid PIN are identical (e.g. 0000, 1111). */
    public static boolean isWeakPin(String pin) {
        if (!isFourDigitPin(pin)) {
            return false;
        }
        char first = pin.charAt(0);
        return pin.charAt(1) == first && pin.charAt(2) == first && pin.charAt(3) == first;
    }

    /** Validates 3-20 char username starting with an ASCII letter, followed by letters, digits, or '_'. */
    public static boolean isValidUsername(String username) {
        if (username == null) {
            return false;
        }
        String u = username.trim();
        if (u.length() < 3 || u.length() > 20) {
            return false;
        }
        char first = u.charAt(0);
        if (!isAsciiLetter(first)) {
            return false;
        }
        for (int i = 1; i < u.length(); i++) {
            char c = u.charAt(i);
            if (!isAsciiLetter(c) && !(c >= '0' && c <= '9') && c != '_') {
                return false;
            }
        }
        return true;
    }

    /** Validates a UM student email ending with @siswa.um.edu.my. */
    public static boolean isUmStudentEmail(String email) {
        if (email == null || email.contains("|")) {
            return false;
        }
        String e = email.trim().toLowerCase();
        String suffix = "@siswa.um.edu.my";
        if (!e.endsWith(suffix)) {
            return false;
        }
        int at = e.indexOf('@');
        if (at <= 0 || e.indexOf('@', at + 1) != -1) {
            return false;
        }
        String local = e.substring(0, at);
        for (int i = 0; i < local.length(); i++) {
            char c = local.charAt(i);
            boolean ok = (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')
                    || c == '.' || c == '_' || c == '-';
            if (!ok) {
                return false;
            }
        }
        return true;
    }

    /** Validates a 2-60 char full name containing at least one letter and no '|'. */
    public static boolean isValidFullName(String name) {
        if (name == null || name.contains("|")) {
            return false;
        }
        String n = name.trim();
        if (n.length() < 2 || n.length() > 60) {
            return false;
        }
        for (int i = 0; i < n.length(); i++) {
            if (Character.isLetter(n.charAt(i))) {
                return true;
            }
        }
        return false;
    }

    private static boolean isAsciiLetter(char c) {
        return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    }

    private static void validateIsoDate(String date, String label) throws BusinessRuleException {
        if (date == null || date.trim().isEmpty()) {
            throw new BusinessRuleException(label + " is required.");
        }
        try {
            LocalDate.parse(date.trim());
        } catch (DateTimeParseException e) {
            throw new BusinessRuleException(label + " must be a valid yyyy-mm-dd date.");
        }
    }

    /** Extends a member's expiry by 1 year from today or their current expiry (whichever is later). */
    public String renewMember(DataStore store, String memberId) throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("Member '" + memberId + "' was not found.");
        }
        LocalDate today = LocalDate.now();
        LocalDate current;
        try {
            current = LocalDate.parse(member.getExpiry());
        } catch (DateTimeParseException e) {
            current = today;
        }
        LocalDate base = current.isAfter(today) ? current : today;
        String renewed = base.plusYears(1).toString();
        member.setExpiry(renewed);
        return renewed;
    }

    /** Deletes a member and cascades removal across memberships, registrations, attendance, and login. */
    public void deleteMember(DataStore store, String memberId) throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("Member '" + memberId + "' was not found.");
        }
        store.deleteMembershipsByMember(member.getId());
        store.deleteRegistrationsByMember(member.getId());
        store.deleteAttendanceByMember(member.getId());
        store.deleteUserByMemberId(member.getId());
        store.deleteMember(member.getId());
    }

    /** Creates a new club after ensuring its name is unique and capacity is valid. */
    public Club addClub(DataStore store, String name, String category, String description, int capacity)
            throws BusinessRuleException {
        if (capacity < 1) {
            throw new BusinessRuleException("Club capacity must be at least 1.");
        }
        if (store.findClubByName(name) != null) {
            throw new BusinessRuleException("A club named '" + name + "' already exists.");
        }
        Club club = new Club(store.nextClubId(), name, category, description, 0, capacity);
        if (!store.addClub(club)) {
            throw new BusinessRuleException("Club storage capacity reached.");
        }
        return club;
    }

    /** Updates an existing club while preventing capacity from dropping below current member count. */
    public void updateClub(DataStore store, String clubId, String name, String category,
                           String description, int capacity) throws BusinessRuleException {
        Club club = store.findClub(clubId);
        if (club == null) {
            throw new BusinessRuleException("Club '" + clubId + "' was not found.");
        }
        Club duplicate = store.findClubByName(name);
        if (duplicate != null && !duplicate.getId().equals(club.getId())) {
            throw new BusinessRuleException("Another club already uses the name '" + name + "'.");
        }
        if (capacity < club.getMemberCount()) {
            throw new BusinessRuleException("Capacity (" + capacity
                    + ") cannot be lower than current enrolled members ("
                    + club.getMemberCount() + ").");
        }
        club.setName(name);
        club.setCategory(category);
        club.setDescription(description);
        club.setCapacity(capacity);
    }

    /** Deletes a club and cascades removal of its memberships and events. */
    public void deleteClub(DataStore store, String clubId) throws BusinessRuleException {
        Club club = store.findClub(clubId);
        if (club == null) {
            throw new BusinessRuleException("Club '" + clubId + "' was not found.");
        }
        Event[] allEvents = store.getAllEvents();
        for (int i = 0; i < allEvents.length; i++) {
            if (allEvents[i].getClubId().equalsIgnoreCase(club.getId())) {
                deleteEvent(store, allEvents[i].getId());
            }
        }
        store.deleteMembershipsByClub(club.getId());
        store.deleteClub(club.getId());
    }

    /** Creates a new event hosted by an existing club. */
    public Event addEvent(DataStore store, String clubId, String name, String date,
                          String location, int capacity, int points)
            throws BusinessRuleException {
        Club club = store.findClub(clubId);
        if (club == null) {
            throw new BusinessRuleException("Hosting club '" + clubId + "' was not found.");
        }
        String cleanName = name == null ? "" : name.trim();
        String cleanLocation = location == null ? "" : location.trim();
        if (cleanName.isEmpty() || cleanLocation.isEmpty()) {
            throw new BusinessRuleException("Event title and venue cannot be blank.");
        }
        validateIsoDate(date, "Event date");
        String cleanDate = date.trim();
        if (cleanDate.compareTo(FileManager.today()) < 0) {
            throw new BusinessRuleException("Event date cannot be in the past.");
        }
        if (capacity < 1) {
            throw new BusinessRuleException("Event capacity must be at least 1.");
        }
        if (points < 0) {
            throw new BusinessRuleException("Loyalty points awarded cannot be negative.");
        }
        Event event = new Event(store.nextEventId(), club.getId(), cleanName, cleanDate,
                cleanLocation, capacity, 0, points);
        if (!store.addEvent(event)) {
            throw new BusinessRuleException("Event storage capacity reached.");
        }
        return event;
    }

    /** Updates event fields while preserving capacity >= current registrations. */
    public void updateEvent(DataStore store, String eventId, String name, String date,
                            String location, int capacity, int points)
            throws BusinessRuleException {
        Event event = store.findEvent(eventId);
        if (event == null) {
            throw new BusinessRuleException("Event '" + eventId + "' was not found.");
        }
        String cleanName = name == null ? "" : name.trim();
        String cleanLocation = location == null ? "" : location.trim();
        if (cleanName.isEmpty() || cleanLocation.isEmpty()) {
            throw new BusinessRuleException("Event title and venue cannot be blank.");
        }
        validateIsoDate(date, "Event date");
        String cleanDate = date.trim();
        if (!cleanDate.equals(event.getDate()) && cleanDate.compareTo(FileManager.today()) < 0) {
            throw new BusinessRuleException("Event date cannot be moved to a past date.");
        }
        if (capacity < event.getRegCount()) {
            throw new BusinessRuleException("Capacity (" + capacity
                    + ") cannot be lower than current registrations ("
                    + event.getRegCount() + ").");
        }
        if (points < 0) {
            throw new BusinessRuleException("Points awarded cannot be negative.");
        }
        event.setName(cleanName);
        event.setDate(cleanDate);
        event.setLocation(cleanLocation);
        event.setCapacity(capacity);
        event.setPointsAwarded(points);
    }

    /** Deletes an event and cascades removal of registrations and attendance records. */
    public void deleteEvent(DataStore store, String eventId) throws BusinessRuleException {
        Event event = store.findEvent(eventId);
        if (event == null) {
            throw new BusinessRuleException("Event '" + eventId + "' was not found.");
        }
        store.deleteRegistrationsByEvent(event.getId());
        store.deleteAttendanceByEvent(event.getId());
        store.deleteEvent(event.getId());
    }
}
