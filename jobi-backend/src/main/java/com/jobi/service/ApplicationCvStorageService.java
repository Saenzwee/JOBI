package com.jobi.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApplicationCvStorageService {

    private static final byte[] PDF_HEADER = {
        '%', 'P', 'D', 'F', '-'
    };

    private static final String PDF_MEDIA_TYPE = "application/pdf";

    private final Path storageDirectory;
    private final long maxFileSizeBytes;

    public ApplicationCvStorageService(
            @Value("${jobi.cv.storage-path:./data/private/cv}")
            String storagePath,
            @Value("${jobi.cv.max-size-bytes:5242880}")
            long maxFileSizeBytes) {

        this.storageDirectory = Paths.get(storagePath)
                .toAbsolutePath()
                .normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    public StoredCv store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debes adjuntar un CV en formato PDF");
        }

        if (file.getSize() > maxFileSizeBytes) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El CV no puede superar los 5 MiB");
        }

        String originalFilename = sanitizeFilename(
                file.getOriginalFilename());
        if (!originalFilename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El CV debe tener extensión PDF");
        }

        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se pudo leer el archivo PDF");
        }

        if (content.length == 0 || content.length > maxFileSizeBytes) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El CV debe tener contenido y no superar los 5 MiB");
        }

        if (!isValidPdf(content)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El archivo adjunto no es un PDF válido");
        }

        String storageKey = UUID.randomUUID().toString();
        Path target = resolveStoragePath(storageKey);

        try {
            Files.createDirectories(storageDirectory);
            Files.write(
                    target,
                    content,
                    StandardOpenOption.CREATE_NEW,
                    StandardOpenOption.WRITE);
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo guardar el CV");
        }

        return new StoredCv(
                storageKey,
                originalFilename,
                content.length,
                sha256(content));
    }

    public byte[] read(String storageKey) {
        Path path = resolveStoragePath(storageKey);

        try {
            return Files.readAllBytes(path);
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo recuperar el CV");
        }
    }

    public byte[] readVerified(
            String storageKey,
            long expectedSize,
            String expectedSha256) {
        byte[] content = read(storageKey);
        if (content.length != expectedSize
                || expectedSha256 == null
                || !sha256(content).equals(expectedSha256)) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "El CV almacenado no pasó la validación de integridad");
        }
        return content;
    }

    public void delete(String storageKey) {
        try {
            Files.deleteIfExists(resolveStoragePath(storageKey));
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "No se pudo limpiar el archivo CV temporal",
                    exception);
        }
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El nombre del archivo CV no es válido");
        }

        String normalized = filename.replace('\\', '/');
        String safeName = normalized.substring(
                normalized.lastIndexOf('/') + 1)
                .replaceAll("[\\p{Cntrl}]", "_");
        if (safeName.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El nombre del archivo CV es demasiado largo");
        }
        return safeName;
    }

    private boolean hasPdfHeader(byte[] content) {
        if (content.length < PDF_HEADER.length) {
            return false;
        }

        for (int index = 0; index < PDF_HEADER.length; index++) {
            if (content[index] != PDF_HEADER[index]) {
                return false;
            }
        }
        return true;
    }

    private boolean hasPdfTrailer(byte[] content) {
        byte[] trailer = { '%', '%', 'E', 'O', 'F' };
        int searchStart = Math.max(
                PDF_HEADER.length,
                content.length - 1024);
        for (int offset = content.length - trailer.length;
                offset >= searchStart;
                offset--) {
            boolean matches = true;
            for (int index = 0; index < trailer.length; index++) {
                if (content[offset + index] != trailer[index]) {
                    matches = false;
                    break;
                }
            }
            if (matches) {
                return true;
            }
        }
        return false;
    }

    private boolean isValidPdf(byte[] content) {
        if (!hasPdfHeader(content) || !hasPdfTrailer(content)) {
            return false;
        }

        try (PDDocument document = Loader.loadPDF(content)) {
            return document.getNumberOfPages() > 0;
        } catch (IOException exception) {
            return false;
        }
    }

    private String sha256(byte[] content) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256")
                            .digest(content));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(
                    "SHA-256 no está disponible en esta JVM",
                    exception);
        }
    }

    private Path resolveStoragePath(String storageKey) {
        try {
            UUID.fromString(storageKey);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró el CV solicitado");
        }

        Path resolved = storageDirectory
                .resolve(storageKey + ".pdf")
                .normalize();
        if (!resolved.startsWith(storageDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró el CV solicitado");
        }
        return resolved;
    }

    public record StoredCv(
            String storageKey,
            String originalFilename,
            long sizeBytes,
            String sha256) {

        public String mediaType() {
            return PDF_MEDIA_TYPE;
        }
    }
}
