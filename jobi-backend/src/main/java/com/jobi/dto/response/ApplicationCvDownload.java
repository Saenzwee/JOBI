package com.jobi.dto.response;

import java.util.Arrays;
import java.util.Objects;

public record ApplicationCvDownload(
        byte[] content,
        String filename,
        long sizeBytes) {

    @Override
    public boolean equals(Object obj) {

        if (this == obj) {
            return true;
        }

        if (!(obj instanceof ApplicationCvDownload other)) {
            return false;
        }

        return sizeBytes == other.sizeBytes
                && Objects.equals(filename, other.filename)
                && Arrays.equals(content, other.content);
    }

    @Override
    public int hashCode() {

        int result = Objects.hash(filename, sizeBytes);

        return 31 * result + Arrays.hashCode(content);
    }

    @Override
    public String toString() {

        return "ApplicationCvDownload[contentLength="
                + (content == null ? 0 : content.length)
                + ", filename=" + filename
                + ", sizeBytes=" + sizeBytes + "]";
    }
}