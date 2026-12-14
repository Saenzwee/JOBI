package com.jobi.dto.response;

public record ApplicationCvDownload(
        byte[] content,
        String filename,
        long sizeBytes) {
}
