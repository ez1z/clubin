import java.io.IOException;
import java.util.Scanner;

/**
 * Main class of the ClubHub console application. Loads the text files
 * into the DataStore, runs the login screen (maximum 3 attempts, same
 * rule as the web frontend) and hands control to the logged-in user's
 * menu. The single call user.showMenu() dispatches to the student or
 * admin menu via polymorphism.
 */
public class ClubHubApp {
    private DataStore store = new DataStore();
    private FileManager files = new FileManager();
    private Scanner in = new Scanner(System.in);

    public static void main(String[] args) {
        new ClubHubApp().run();
    }

    /** Application loop: load data, then repeat login/logout until exit. */
    private void run() {
        System.out.println("==========================================");
        System.out.println("   ClubHub - Campus Club Management");
        System.out.println("==========================================");
        try {
            files.load(store);
        } catch (IOException e) {
            System.out.println("Could not load data files: " + e.getMessage());
            System.out.println("Starting with an empty store; changes may not be saved.");
        }
        while (true) {
            System.out.println();
            System.out.println("1. Log in");
            System.out.println("0. Exit");
            int choice = InputReader.readInt(in, "Choose an option: ");
            if (choice == 0) {
                System.out.println("Goodbye!");
                return;
            }
            if (choice == 1) {
                login();
            } else {
                System.out.println("Invalid option, please choose again.");
            }
        }
    }

    /** Login screen with a 3-attempt limit. */
    private void login() {
        int attempts = 0;
        while (attempts < 3) {
            System.out.println();
            System.out.print("Username: ");
            String username = in.nextLine().trim();
            System.out.print("PIN: ");
            String pin = in.nextLine().trim();
            User user = store.findUser(username);
            if (user != null && user.checkPin(pin)) {
                user.showMenu(in, store);
                saveQuietly();
                return;
            }
            attempts++;
            System.out.println("Invalid login. " + (3 - attempts) + " attempts left.");
        }
        System.out.println("Too many failed attempts. Returning to the main screen.");
    }

    /** Saves the store after a session; prints a warning instead of crashing on IO errors. */
    private void saveQuietly() {
        try {
            files.save(store);
        } catch (IOException e) {
            System.out.println("Warning: could not save data files: " + e.getMessage());
        }
    }
}
