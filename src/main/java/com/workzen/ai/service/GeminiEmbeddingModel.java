package com.workzen.ai.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Lightweight EmbeddingModel calling Google Gemini's text-embedding-004 REST API (768 dims).
 * Keeps Groq as the OpenAI-compatible chat provider without any bean conflict.
 */
@Component
@Primary
@ConditionalOnProperty(name = "app.ai.enabled", havingValue = "true")
public class GeminiEmbeddingModel implements EmbeddingModel {

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GeminiEmbeddingModel(
            @Value("${app.ai.gemini.api-key:}") String apiKey,
            @Value("${app.ai.gemini.embedding-model:gemini-embedding-001}") String model) {
        this.apiKey = apiKey;
        this.model = model;
        this.restClient = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com/v1beta")
                .build();
    }

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY is not configured");
        }
        List<String> texts = request.getInstructions();
        List<Embedding> results = new ArrayList<>(texts.size());
        for (int i = 0; i < texts.size(); i++) {
            float[] vec = embedSingle(texts.get(i));
            results.add(new Embedding(vec, i));
        }
        return new EmbeddingResponse(results);
    }

    @Override
    public float[] embed(Document document) {
        return embedSingle(document.getText());
    }

    @Override
    public int dimensions() {
        return 768;
    }

    @SuppressWarnings("unchecked")
    private float[] embedSingle(String text) {
        Map<String, Object> body = Map.of(
                "model", "models/" + model,
                "outputDimensionality", 768,
                "content", Map.of("parts", List.of(Map.of("text", text))));

        Map<String, Object> response = restClient.post()
                .uri("/models/{model}:embedContent?key={key}", model, apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(Map.class);

        if (response == null || !response.containsKey("embedding")) {
            throw new IllegalStateException("Empty embedding response from Gemini API");
        }
        Map<String, Object> embedding = (Map<String, Object>) response.get("embedding");
        List<Number> values = (List<Number>) embedding.get("values");
        float[] result = new float[values.size()];
        for (int i = 0; i < values.size(); i++) {
            result[i] = values.get(i).floatValue();
        }
        return result;
    }
}
