package clubhub.model;

import clubhub.storage.DataStore;
import clubhub.storage.FileManager;
import clubhub.ui.AdminMenu;
import java.util.Scanner;

/**
 * Administrator user subclass. Delegates console interaction to {@link AdminMenu}
 * so officers can manage members, clubs, events, run attendance check-in,
 * generate text reports, and request AI engagement insights.
 */
public class Admin extends User {

    /**
     * Creates an administrator login account.
     *
     * @param username login username
     * @param pin      login PIN
     * @param memberId "-" (admin accounts are not bound to a student profile)
     */
    public Admin(String username, String pin, String memberId) {
        super(username, pin, memberId);
    }

    @Override
    public void showMenu(Scanner in, DataStore store, FileManager files) {
        new AdminMenu(this, store, files).run(in);
    }

    @Override
    public String getRole() {
        return "admin";
    }

    @Override
    public String getAccessSummary() {
        return "Full operations desk: manage members/clubs/events, check-in, reports, AI insights";
    }
}
