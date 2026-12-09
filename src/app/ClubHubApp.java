package app;

import exception.BusinessRuleException;
import model.Member;
import model.User;
import service.ClubService;
import storage.DataStore;
import storage.FileManager;
import ui.InputReader;
import java.io.IOException;
import java.time.LocalDate;
import java.util.Scanner;

/**
 * Main entry point for the ClubHub campus club & society management console
 * application (WIX1002 / FOP Hackathon).
 *
 * Loads pipe-delimited .txt data into array-backed storage, authenticates users
 * with a 3-attempt limit, and dispatches polymorphically through
 * {@link User#showMenu(Scanner, DataStore, FileManager)}.
 */
public class ClubHubApp {
    private static final int MAX_LOGIN_ATTEMPTS = 3;

    private final DataStore store = new DataStore();
    private final FileManager files = new FileManager();
    private final ClubService service = new ClubService();
    private final Scanner in = new Scanner(System.in);

    public static void main(String[] args) {
        new ClubHubApp().run();
    }

    /** Application lifecycle loop: load data, authenticate, run role menu, save on exit. */
    private void run() {
        printBanner();
        try {
            files.load(store);
        } catch (IOException e) {
            System.out.println("[Warning] Could not load data files: " + e.getMessage());
            System.out.println("          Starting with an empty in-memory store.");
        }

        boolean active = true;
        try {
            while (active) {
                System.out.println();
                System.out.println("  1. Log in");
                System.out.println("  2. Sign up (new student account)");
                System.out.println("  3. View demo credentials & SDG alignment");
                System.out.println("  0. Exit");
                int choice = InputReader.readInt(in, "Choose an option: ");
                if (choice == 0) {
                    files.saveQuietly(store);
                    System.out.println("Data saved. Goodbye!");
                    active = false;
                } else if (choice == 1) {
                    handleLogin();
                } else if (choice == 2) {
                    handleSignup();
                } else if (choice == 3) {
                    printOverview();
                } else {
                    System.out.println("  Invalid option. Please choose 0-3.");
                }
            }
        } catch (InputReader.EndOfInputException e) {
            System.out.println();
            files.saveQuietly(store);
            System.out.println("Input ended. Data saved. Goodbye!");
        }
    }

    private void printBanner() {
        System.out.println("====================================================");
        System.out.println("  CLUBHUB  |  Campus Club & Society Management");
        System.out.println("  WIX1002 Fundamentals of Programming Hackathon");
        System.out.println("====================================================");
    }

    private void printOverview() {
        System.out.println();
        System.out.println("--- Demo Accounts ---");
        System.out.println("  Student : student / 1234  (Nurul Izzah   - Gold tier)");
        System.out.println("  Student : aisyah  / 2345  (Aisyah Rahman - Expiring soon)");
        System.out.println("  Student : weijian / 3456  (Lim Wei Jian  - Bronze tier)");
        System.out.println("  Student : arjun   / 5678  (Arjun Nair    - Expired)");
        System.out.println("  Admin   : admin   / 4321  (Operations Desk)");
        System.out.println("  New students can self-register anytime via option 2 (Sign up).");
        System.out.println("--- UN SDG Alignment ---");
        System.out.println("  SDG 4  (Quality Education)              : Expands inclusive co-curricular learning.");
        System.out.println("  SDG 11 (Sustainable Cities & Communities): Strengthens active student communities.");
    }

    /** Enforces a 3-attempt login guard and invokes polymorphic User.showMenu(). */
    private void handleLogin() {
        int attempts = 0;
        while (attempts < MAX_LOGIN_ATTEMPTS) {
            System.out.println();
            String username = InputReader.readRawLine(in, "Username: ").trim();
            String pin = InputReader.readRawLine(in, "PIN: ").trim();
            if (username.isEmpty() || pin.isEmpty()) {
                System.out.println("  Username and PIN cannot be blank.");
                continue;
            }

            User user = store.findUser(username);
            if (user != null && user.checkPin(pin)) {
                System.out.println();
                System.out.println("Welcome, " + user.getUsername() + " [" + user.getRole().toUpperCase() + "]");
                System.out.println("Access: " + user.getAccessSummary());
                user.showMenu(in, store, files);
                files.saveQuietly(store);
                return;
            }
            attempts++;
            int remaining = MAX_LOGIN_ATTEMPTS - attempts;
            System.out.println("  Invalid credentials. " + remaining + " attempt(s) remaining.");
        }
        System.out.println("  Maximum login attempts reached. Returning to main menu.");
    }

    /** Guides a new student through self-registration and signs them in on success. */
    private void handleSignup() {
        if (!store.canAddMember() || !store.canAddUser()) {
            System.out.println("  Registration is currently unavailable: storage capacity reached.");
            return;
        }
        System.out.println();
        System.out.println("=== Student Sign Up ===");

        String fullName;
        while (true) {
            fullName = InputReader.readText(in, "Full name: ");
            if (ClubService.isValidFullName(fullName)) {
                break;
            }
            System.out.println("  Full name must be 2-60 characters and contain at least one letter.");
        }

        String emailLower;
        while (true) {
            String rawEmail = InputReader.readText(in, "UM student email (@siswa.um.edu.my): ");
            if (!ClubService.isUmStudentEmail(rawEmail)) {
                System.out.println("  Please use a valid @siswa.um.edu.my email (letters, digits, ., _, - before @).");
                continue;
            }
            emailLower = rawEmail.trim().toLowerCase();
            if (store.findMemberByEmail(emailLower) != null) {
                System.out.println("  That email is already registered.");
                continue;
            }
            break;
        }

        String username;
        while (true) {
            username = InputReader.readText(in, "Choose a username (3-20 letters, digits or _): ");
            if (!ClubService.isValidUsername(username)) {
                System.out.println("  Username must be 3-20 characters, start with a letter, and use only letters, digits, or '_'.");
                continue;
            }
            if (store.findUser(username) != null) {
                System.out.println("  Username '" + username + "' is already taken.");
                continue;
            }
            break;
        }

        String pin;
        while (true) {
            pin = InputReader.readPin(in, "Choose a 4-digit PIN: ");
            if (ClubService.isWeakPin(pin)) {
                System.out.println("  Please choose a stronger PIN (avoid 4 identical digits like 1111).");
                continue;
            }
            String confirmPin = InputReader.readPin(in, "Confirm PIN: ");
            if (!pin.equals(confirmPin)) {
                System.out.println("  PINs do not match. Please try again.");
                continue;
            }
            break;
        }

        String previewExpiry = LocalDate.now().plusYears(1).toString();
        System.out.println();
        System.out.println("--- Registration Summary ---");
        System.out.println("  Name     : " + fullName);
        System.out.println("  Email    : " + emailLower);
        System.out.println("  Username : " + username);
        System.out.println("  Tier     : Bronze (0 pts)");
        System.out.println("  Validity : Until " + previewExpiry);
        if (!InputReader.confirm(in, "Create this account?")) {
            System.out.println("  Sign-up cancelled.");
            return;
        }

        try {
            Member created = service.registerStudent(store, fullName, emailLower, username, pin);
            files.saveQuietly(store);
            System.out.println("  Account created! Member ID: " + created.getId()
                    + " | Membership valid until " + created.getExpiry());
            User u = store.findUser(username);
            if (u != null) {
                System.out.println();
                System.out.println("Welcome, " + u.getUsername() + " [" + u.getRole().toUpperCase() + "]");
                System.out.println("Access: " + u.getAccessSummary());
                u.showMenu(in, store, files);
                files.saveQuietly(store);
            }
        } catch (BusinessRuleException e) {
            System.out.println("  [Error] " + e.getMessage());
        }
    }
}
