package clubhub.model;

import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import java.util.Scanner;

/**
 * Abstract parent class representing a login account in ClubHub.
 * Concrete subclasses ({@link Student} and {@link Admin}) override
 * {@link #showMenu(Scanner, DataStore, FileManager)}, {@link #getRole()},
 * and {@link #getAccessSummary()} to provide role-specific behaviour via
 * polymorphism.
 *
 * Stored in users.txt as: username|pin|role|memberId
 */
public abstract class User implements FileRecord {
    private final String username;
    private final String pin;
    private final String memberId; // Linked Member ID, or "-" for admin accounts

    /**
     * Constructs a user account.
     *
     * @param username login handle entered at authentication
     * @param pin      PIN checked at authentication
     * @param memberId linked Member ID, or "-" if no member profile applies
     */
    public User(String username, String pin, String memberId) {
        this.username = username;
        this.pin = pin;
        this.memberId = memberId;
    }

    /**
     * Displays and handles the interactive console menu for this user's role.
     *
     * @param in    shared console Scanner
     * @param store in-memory array store
     * @param files text-file persistence manager
     */
    public abstract void showMenu(Scanner in, DataStore store, FileManager files);

    /**
     * Returns the role identifier written to users.txt ("student" or "admin").
     *
     * @return role string
     */
    public abstract String getRole();

    /**
     * Returns a short description of the permissions granted to this role.
     *
     * @return human-readable access summary
     */
    public abstract String getAccessSummary();

    /**
     * Verifies whether the supplied PIN matches this account's stored PIN.
     *
     * @param enteredPin PIN typed by the user
     * @return true when the PIN matches exactly
     */
    public boolean checkPin(String enteredPin) {
        return pin.equals(enteredPin);
    }

    public String getUsername() {
        return username;
    }

    public String getMemberId() {
        return memberId;
    }

    @Override
    public String toFileString() {
        return username + "|" + pin + "|" + getRole() + "|" + memberId;
    }

    /**
     * Reconstructs a Student or Admin account from one line of users.txt.
     *
     * @param line pipe-delimited record line
     * @return parsed User subclass instance, or null if malformed
     */
    public static User fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 4) {
            return null;
        }
        String username = parts[0].trim();
        String pin = parts[1].trim();
        String role = parts[2].trim().toLowerCase();
        String memberId = parts[3].trim();
        if (username.isEmpty() || pin.isEmpty() || memberId.isEmpty()) {
            return null;
        }
        if ("admin".equals(role)) {
            return new Admin(username, pin, memberId);
        }
        if ("student".equals(role)) {
            return new Student(username, pin, memberId);
        }
        return null;
    }
}
