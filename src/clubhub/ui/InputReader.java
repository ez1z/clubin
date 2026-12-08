package clubhub.ui;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Scanner;

/**
 * Crash-proof console input helpers wrapping a shared {@link Scanner}.
 * Prevents NumberFormatException crashes, rejects the '|' file delimiter so
 * text storage cannot be corrupted, and validates ISO dates and emails.
 */
public final class InputReader {

    private InputReader() {
    }

    /** Unchecked signal thrown when standard input reaches EOF (Ctrl+Z / Ctrl+D / closed pipe). */
    public static final class EndOfInputException extends RuntimeException {
        private static final long serialVersionUID = 1L;
        public EndOfInputException() {
            super("End of input stream reached");
        }
    }

    /** Prints prompt and reads one line, throwing EndOfInputException cleanly on EOF. */
    public static String readRawLine(Scanner in, String prompt) {
        if (prompt != null && !prompt.isEmpty()) {
            System.out.print(prompt);
        }
        if (!in.hasNextLine()) {
            throw new EndOfInputException();
        }
        return in.nextLine();
    }

    /** Reads any whole number, re-prompting until valid. */
    public static int readInt(Scanner in, String prompt) {
        while (true) {
            String line = readRawLine(in, prompt).trim();
            try {
                return Integer.parseInt(line);
            } catch (NumberFormatException e) {
                System.out.println("  Invalid input: please enter a whole number.");
            }
        }
    }

    /** Reads a whole number strictly >= minValue. */
    public static int readIntMin(Scanner in, String prompt, int minValue) {
        while (true) {
            int value = readInt(in, prompt);
            if (value >= minValue) {
                return value;
            }
            System.out.println("  Value must be at least " + minValue + ".");
        }
    }

    /** Reads an optional integer; blank input returns currentValue. */
    public static int readOptionalIntMin(Scanner in, String prompt, int currentValue, int minValue) {
        while (true) {
            String line = readRawLine(in, prompt + " [" + currentValue + "]: ").trim();
            if (line.isEmpty()) {
                return currentValue;
            }
            try {
                int parsed = Integer.parseInt(line);
                if (parsed >= minValue) {
                    return parsed;
                }
                System.out.println("  Value must be at least " + minValue + ".");
            } catch (NumberFormatException e) {
                System.out.println("  Invalid input: enter a whole number or press Enter to keep current.");
            }
        }
    }

    /** Reads non-blank text that does not contain the '|' file separator. */
    public static String readText(Scanner in, String prompt) {
        while (true) {
            String text = readRawLine(in, prompt).trim();
            if (text.isEmpty()) {
                System.out.println("  This field cannot be blank.");
            } else if (text.contains("|")) {
                System.out.println("  The '|' character is reserved for storage and cannot be used.");
            } else {
                return text;
            }
        }
    }

    /** Reads a 4-digit numeric PIN. */
    public static String readPin(Scanner in, String prompt) {
        while (true) {
            String pin = readText(in, prompt);
            if (pin.length() == 4
                    && Character.isDigit(pin.charAt(0))
                    && Character.isDigit(pin.charAt(1))
                    && Character.isDigit(pin.charAt(2))
                    && Character.isDigit(pin.charAt(3))) {
                return pin;
            }
            System.out.println("  PIN must be a 4-digit number (e.g. 1234).");
        }
    }

    /** Reads optional text; blank input returns currentValue. */
    public static String readOptionalText(Scanner in, String prompt, String currentValue) {
        while (true) {
            String text = readRawLine(in, prompt + " [" + currentValue + "]: ").trim();
            if (text.isEmpty()) {
                return currentValue;
            }
            if (text.contains("|")) {
                System.out.println("  The '|' character is reserved for storage and cannot be used.");
            } else {
                return text;
            }
        }
    }

    /** Reads a basic validated email address without '|'. */
    public static String readEmail(Scanner in, String prompt) {
        while (true) {
            String email = readText(in, prompt);
            int at = email.indexOf('@');
            int dot = email.lastIndexOf('.');
            if (at > 0 && dot > at + 1 && dot < email.length() - 1) {
                return email;
            }
            System.out.println("  Please enter a valid email address (e.g. name@siswa.um.edu.my).");
        }
    }

    /** Reads an optional email; blank input returns currentValue. */
    public static String readOptionalEmail(Scanner in, String prompt, String currentValue) {
        while (true) {
            String text = readRawLine(in, prompt + " [" + currentValue + "]: ").trim();
            if (text.isEmpty()) {
                return currentValue;
            }
            if (text.contains("|")) {
                System.out.println("  The '|' character is not allowed.");
                continue;
            }
            int at = text.indexOf('@');
            int dot = text.lastIndexOf('.');
            if (at > 0 && dot > at + 1 && dot < text.length() - 1) {
                return text;
            }
            System.out.println("  Please enter a valid email address or press Enter to keep current.");
        }
    }

    /** Reads a calendar date formatted as yyyy-mm-dd. */
    public static String readDate(Scanner in, String prompt) {
        while (true) {
            String text = readRawLine(in, prompt).trim();
            try {
                LocalDate.parse(text);
                return text;
            } catch (DateTimeParseException e) {
                System.out.println("  Please enter a valid date as yyyy-mm-dd (e.g. 2027-01-31).");
            }
        }
    }

    /** Reads an optional date; blank input returns currentValue. */
    public static String readOptionalDate(Scanner in, String prompt, String currentValue) {
        while (true) {
            String text = readRawLine(in, prompt + " [" + currentValue + "]: ").trim();
            if (text.isEmpty()) {
                return currentValue;
            }
            try {
                LocalDate.parse(text);
                return text;
            } catch (DateTimeParseException e) {
                System.out.println("  Invalid date format: use yyyy-mm-dd or press Enter to keep current.");
            }
        }
    }

    /** Prompts for a yes/no confirmation. */
    public static boolean confirm(Scanner in, String prompt) {
        String answer = readRawLine(in, prompt + " (y/n): ").trim().toLowerCase();
        return answer.equals("y") || answer.equals("yes");
    }
}
