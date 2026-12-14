package com.jobi.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

class ApplicationCvStorageServiceTest {

    @TempDir
    Path tempDirectory;

    @Test
    void storesPdfOutsidePublicResourcesAndSanitizesFilename()
            throws Exception {
        ApplicationCvStorageService storage =
                new ApplicationCvStorageService(
                        tempDirectory.toString(),
                        1024);
        byte[] content = createPdf();
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "C:\\fakepath\\resume.pdf",
                "application/pdf",
                content);

        ApplicationCvStorageService.StoredCv stored =
                storage.store(file);

        assertEquals("resume.pdf", stored.originalFilename());
        assertEquals(content.length, stored.sizeBytes());
        assertArrayEquals(content, storage.read(stored.storageKey()));
        assertTrue(
                java.nio.file.Files.exists(
                        tempDirectory.resolve(stored.storageKey() + ".pdf")));
        storage.delete(stored.storageKey());
    }

    @Test
    void rejectsFilesWithoutPdfHeaderAndTrailer() {
        ApplicationCvStorageService storage =
                new ApplicationCvStorageService(
                        tempDirectory.toString(),
                        1024);
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "resume.pdf",
                "application/pdf",
                "%PDF-1.7\n%%EOF\n"
                        .getBytes(StandardCharsets.US_ASCII));

        assertThrows(
                ResponseStatusException.class,
                () -> storage.store(file));
    }

    @Test
    void rejectsFilesOverConfiguredMaximumSize() throws Exception {
        ApplicationCvStorageService storage =
                new ApplicationCvStorageService(
                        tempDirectory.toString(),
                        10);
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "resume.pdf",
                "application/pdf",
                createPdf());

        assertThrows(
                ResponseStatusException.class,
                () -> storage.store(file));
    }

    @Test
    void rejectsFilesLargerThanFiveMebibytes() {
        ApplicationCvStorageService storage =
                new ApplicationCvStorageService(
                        tempDirectory.toString(),
                        5L * 1024 * 1024);
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "resume.pdf",
                "application/pdf",
                new byte[5 * 1024 * 1024 + 1]);

        assertThrows(
                ResponseStatusException.class,
                () -> storage.store(file));
    }

    @Test
    void rejectsModifiedStoredContent() throws Exception {
        ApplicationCvStorageService storage =
                new ApplicationCvStorageService(
                        tempDirectory.toString(),
                        1024);
        byte[] content = createPdf();
        ApplicationCvStorageService.StoredCv stored = storage.store(
                new MockMultipartFile(
                        "cv",
                        "resume.pdf",
                        "application/pdf",
                        content));
        byte[] modified = content.clone();
        modified[modified.length / 2] ^= 1;
        Files.write(
                tempDirectory.resolve(stored.storageKey() + ".pdf"),
                modified);

        assertThrows(
                ResponseStatusException.class,
                () -> storage.readVerified(
                        stored.storageKey(),
                        stored.sizeBytes(),
                        stored.sha256()));
    }

    private byte[] createPdf() throws Exception {
        try (PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            document.addPage(new PDPage());
            document.save(output);
            return output.toByteArray();
        }
    }
}
