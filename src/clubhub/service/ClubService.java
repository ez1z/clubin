package clubhub.service;

import clubhub.exception.BusinessRuleException;
import clubhub.model.Attendance;
import clubhub.model.Club;
import clubhub.model.Event;
import clubhub.model.Member;
import clubhub.model.Membership;
import clubhub.model.Registration;
import clubhub.model.Student;
import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import java.time.LocalDate;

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
        if (points < 0) {
            throw new BusinessRuleException("Loyalty points cannot be negative.");
        }
        if (username != null && !username.isEmpty()) {
            if (store.findUser(username) != null) {
                throw new BusinessRuleException("Username '" + username + "' is already taken.");
            }
            if (pin == null || pin.isEmpty()) {
                throw new BusinessRuleException("PIN is required when creating a login account.");
            }
        }
        String id = store.nextMemberId();
        Member member = new Member(id, name, email, points, expiry);
        if (!store.addMember(member)) {
            throw new BusinessRuleException("Member storage capacity reached.");
        }
        if (username != null && !username.isEmpty()) {
            store.addUser(new Student(username, pin, id));
        }
        return member;
    }

    /** Extends a member's expiry by 1 year from today or their current expiry (whichever is later). */
    public String renewMember(DataStore store, String memberId) throws BusinessRuleException {
        Member member = store.findMember(memberId);
        if (member == null) {
            throw new BusinessRuleException("Member '" + memberId + "' was not found.");
        }
        LocalDate today = LocalDate.now();
        LocalDate current = LocalDate.parse(member.getExpiry());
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
        if (capacity < 1) {
            throw new BusinessRuleException("Event capacity must be at least 1.");
        }
        if (points < 0) {
            throw new BusinessRuleException("Loyalty points awarded cannot be negative.");
        }
        Event event = new Event(store.nextEventId(), club.getId(), name, date,
                location, capacity, 0, points);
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
        if (capacity < event.getRegCount()) {
            throw new BusinessRuleException("Capacity (" + capacity
                    + ") cannot be lower than current registrations ("
                    + event.getRegCount() + ").");
        }
        if (points < 0) {
            throw new BusinessRuleException("Points awarded cannot be negative.");
        }
        event.setName(name);
        event.setDate(date);
        event.setLocation(location);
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
