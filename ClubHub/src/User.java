import java.util.Scanner;

/**
 * Abstract parent class for every login account in ClubHub.
 * Subclasses (Student, Admin) override showMenu() to print and run
 * their own text menu, so a single User reference dispatches to
 * different behaviour depending on the role (polymorphism).
 */
public abstract class User implements FileRecord {
    private String username;
    private String pin;
    private String memberId; // links the account to a Member profile; "-" for admin

    /**
     * Creates an account.
     * @param username login name typed at the login screen
     * @param pin secret PIN checked at login
     * @param memberId Member profile ID, or "-" when the account has none
     */
    public User(String username, String pin, String memberId) {
        this.username = username;
        this.pin = pin;
        this.memberId = memberId;
    }

    /** Prints and handles this role's menu. Returns when the user logs out. */
    public abstract void showMenu(Scanner in, DataStore store);

    /** Role name stored in users.txt ("student" or "admin"). */
    public abstract String getRole();

    /** Checks the PIN entered at the login screen. */
    public boolean checkPin(String enteredPin) {
        return pin.equals(enteredPin);
    }

    public String getUsername() {
        return username;
    }

    public String getMemberId() {
        return memberId;
    }

    /** Serialises this account to one line of users.txt. */
    @Override
    public String toFileString() {
        return username + "|" + pin + "|" + getRole() + "|" + memberId;
    }

    /** Rebuilds a Student or Admin account from one line of users.txt. */
    public static User fromFileString(String line) {
        String[] parts = line.split("\\|");
        if (parts.length < 4) {
            return null;
        }
        if (parts[2].equals("admin")) {
            return new Admin(parts[0], parts[1], parts[3]);
        }
        return new Student(parts[0], parts[1], parts[3]);
    }
}
