package com.jobi.validation;

/** Reglas de texto compartidas por los DTO de entrada. */
public final class ValidationPatterns {

    private ValidationPatterns() {
    }

    // Espacios que también elimina String.trim() de JavaScript.
    private static final String SPACE =
            "\\p{Zs}\\t\\n\\x0B\\f\\r\\u2028\\u2029\\uFEFF";

    public static final String NO_EDGE_WHITESPACE =
            "(?s)(?![" + SPACE + "]).*(?<![" + SPACE + "])";

    public static final String CONTAINS_LETTER = "(?s).*\\p{L}.*";

    public static final String PERSON_NAME =
            "\\p{L}[\\p{L}\\p{M}]*+(?:[ '’\\-]\\p{L}[\\p{L}\\p{M}]*+)*+";

    public static final String OPTIONAL_PHONE =
            "(?:|(?=(?:[^0-9]*+[0-9]){7,15}[^0-9]*+\\z)"
            + "\\+?(?:[0-9]++|\\([0-9]++\\))(?:[ -](?:[0-9]++|\\([0-9]++\\)))*+"
            + ")";

    public static final String OPTIONAL_RUC = "(?:|[0-9]{11})";

    public static final String NON_BLANK_PASSWORD =
            "(?s).*[^" + SPACE + "].*";
}
