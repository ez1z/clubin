package clubhub.app;

import clubhub.model.User;
import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import clubhub.ui.InputReader;
import java.io.IOException;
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
                System.out.println("  2. View demo credentials & SDG alignment");
                System.out.println("  0. Exit");
                int choice = InputReader.readInt(in, "Choose an option: ");
                if (choice == 0) {
                    files.saveQuietly(store);
                    System.out.println("Data saved. Goodbye!");
                    active = false;
                } else if (choice == 1) {
                    handleLogin();
                } else if (choice == 2) {
                    printOverview();
                } else {
                    System.out.println("  Invalid option. Please choose 0, 1, or 2.");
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
}
