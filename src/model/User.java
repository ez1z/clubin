package model;

import security.PinHasher;
import storage.DataStore;
import storage.FileManager;
import java.util.Scanner;

/**
 * Abstract parent class representing a login account in ClubHub.
 * Concrete subclasses ({@link Student} and {@link Admin}) override
 * {@link #showMenu(Scanner, DataStore, FileManager)}, {@link #getRole()},
 * and {@link #getAccessSummary()} to provide role-specific behaviour via
 * polymorphism.
 *
 * Stored in users.txt as: username|pinHash|role|memberId
 */
public abstract class User implements FileRecord {
    private final String username;
    private String pinHash;
    private final String memberId; // Linked Member ID, or "-" for admin accounts
    private final boolean migratedFromPlaintext;

    /**
     * Constructs a user account. Plaintext PINs are automatically hashed with a
     * salted SHA-256 digest and flagged for migration persistence.
     *
     * @param username login handle entered at authentication
     * @param pin      plaintext PIN or pre-hashed {@code sha256$salt$hash} string
     * @param memberId linked Member ID, or "-" if no member profile applies
     */
    public User(String username, String pin, String memberId) {
        this.username = username;
        boolean legacy = !PinHasher.isHashed(pin);
        this.pinHash = legacy ? PinHasher.hash(pin) : pin;
        this.memberId = memberId;
        this.migratedFromPlaintext = legacy;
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
     * Verifies whether the supplied PIN matches this account's stored PIN hash.
     *
     * @param enteredPin PIN typed by the user
     * @return true when the PIN matches
     */
    public boolean checkPin(String enteredPin) {
        return PinHasher.verify(enteredPin, pinHash);
    }

    /** Replaces the account PIN with a freshly salted SHA-256 hash. */
    public void changePin(String newPin) {
        this.pinHash = PinHasher.hash(newPin);
    }

    /** Returns true if the constructor upgraded a legacy plaintext PIN. */
    public boolean wasMigratedFromPlaintext() {
        return migratedFromPlaintext;
    }

    public String getUsername() {
        return username;
    }

    public String getMemberId() {
        return memberId;
    }

    @Override
    public String toFileString() {
        return username + "|" + pinHash + "|" + getRole() + "|" + memberId;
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
