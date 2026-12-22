package com.workzen.ai.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class TextChunkerTest {

    private final TextChunker chunker = new TextChunker();

    @Test
    void returnsEmptyListForNullOrBlankInput() {
        assertTrue(chunker.chunk(null, 100, 20).isEmpty());
        assertTrue(chunker.chunk("   ", 100, 20).isEmpty());
    }

    @Test
    void rejectsInvalidChunkParameters() {
        assertThrows(IllegalArgumentException.class, () -> chunker.chunk("policy text", 0, 0));
        assertThrows(IllegalArgumentException.class, () -> chunker.chunk("policy text", 10, -1));
        assertThrows(IllegalArgumentException.class, () -> chunker.chunk("policy text", 10, 10));
    }

    @Test
    void snapsToWordBoundariesWithoutSplittingMidWord() {
        String text = "Annual leave policy allows paid time off after probation completes cleanly.";
        List<String> chunks = chunker.chunk(text, 30, 6);
        assertTrue(chunks.size() >= 2);
        assertEquals("Annual leave policy allows", chunks.get(0));
    }

    @Test
    void returnsImmutableChunkList() {
        List<String> chunks = chunker.chunk("Short HR policy text.", 50, 10);
        assertThrows(UnsupportedOperationException.class, () -> chunks.add("extra"));
    }
}
