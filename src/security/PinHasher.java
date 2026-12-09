package security;

import java.io.UnsupportedEncodingException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;

/**
 * Salted SHA-256 PIN hashing and verification utility.
 *
 * Stored format: {@code sha256$<32-char-hex-salt>$<64-char-hex-digest>}
 * where the digest is {@code SHA-256(UTF-8 bytes of saltHex + ":" + pin)}.
 * Kept byte-for-byte compatible with the web companion in {@code docs/data.js}.
 */
public final class PinHasher {
    public static final String PREFIX = "sha256$";
    private static final int SALT_BYTES = 16;
    private static final char[] HEX_DIGITS = "0123456789abcdef".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private PinHasher() {
    }

    /** Generates a random 16-byte salt and returns the salted SHA-256 hash string. */
    public static String hash(String pin) {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        return hash(pin, toHex(salt));
    }

    /** Computes {@code sha256$<saltHex>$<sha256(saltHex + ":" + pin)>}. */
    public static String hash(String pin, String saltHex) {
        if (pin == null || saltHex == null) {
            throw new IllegalArgumentException("PIN and salt must not be null.");
        }
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] input = (saltHex + ":" + pin).getBytes("UTF-8");
            byte[] digest = md.digest(input);
            return PREFIX + saltHex + "$" + toHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm unavailable.", e);
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException("UTF-8 encoding unavailable.", e);
        }
    }

    /** Returns true if {@code stored} matches {@code sha256$<salt>$<hash>}. */
    public static boolean isHashed(String stored) {
        if (stored == null || !stored.startsWith(PREFIX)) {
            return false;
        }
        String[] parts = stored.split("\\$", -1);
        return parts.length == 3 && !parts[1].isEmpty() && !parts[2].isEmpty();
    }

    /**
     * Verifies a plaintext PIN against either a salted SHA-256 hash or a
     * legacy plaintext value. Uses constant-time byte comparison for hashes.
     */
    public static boolean verify(String pin, String stored) {
        if (pin == null || stored == null) {
            return false;
        }
        if (isHashed(stored)) {
            String[] parts = stored.split("\\$", -1);
            String computed = hash(pin, parts[1]);
            try {
                return MessageDigest.isEqual(
                        computed.getBytes("UTF-8"),
                        stored.getBytes("UTF-8"));
            } catch (UnsupportedEncodingException e) {
                throw new IllegalStateException("UTF-8 encoding unavailable.", e);
            }
        }
        return stored.equals(pin);
    }

    private static String toHex(byte[] bytes) {
        char[] out = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            out[i * 2] = HEX_DIGITS[v >>> 4];
            out[i * 2 + 1] = HEX_DIGITS[v & 0x0F];
        }
        return new String(out);
    }
}
