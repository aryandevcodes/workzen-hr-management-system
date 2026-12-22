package com.workzen.ai.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

/**
 * Splits policy documents into overlapping chunks while snapping back to
 * whitespace/newline boundaries when possible to preserve word integrity.
 */
@Service
public class TextChunker {

    public List<String> chunk(String text, int size, int overlap) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        if (size <= 0) {
            throw new IllegalArgumentException("chunkSize must be greater than 0");
        }
        if (overlap < 0 || overlap >= size) {
            throw new IllegalArgumentException("overlap must be >= 0 and < chunkSize");
        }

        String normalized = text.trim();
        List<String> chunks = new ArrayList<>();

        int start = 0;
        while (start < normalized.length()) {
            int rawEnd = Math.min(start + size, normalized.length());
            int end = rawEnd;

            // Snap back to whitespace so words aren't split mid-token
            if (rawEnd < normalized.length()) {
                int lastBreak = normalized.lastIndexOf('\n', rawEnd);
                if (lastBreak <= start + size / 2) {
                    lastBreak = normalized.lastIndexOf(' ', rawEnd);
                }
                if (lastBreak > start + size / 2) {
                    end = lastBreak;
                }
            }

            String chunk = normalized.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                chunks.add(chunk);
            }

            if (rawEnd >= normalized.length()) {
                break;
            }
            int nextStart = Math.max(start + 1, end - overlap);
            start = nextStart;
        }

        return List.copyOf(chunks);
    }
}
