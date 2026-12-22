package com.workzen.ai.service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import com.workzen.entity.HrPolicyDocument;
import com.workzen.repository.HrPolicyDocumentRepository;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@ConditionalOnProperty(name = "app.ai.enabled", havingValue = "true")
public class HrPolicyRagService {

    private static final int DEFAULT_CHUNK_SIZE = 1000;
    private static final int DEFAULT_CHUNK_OVERLAP = 150;
    private static final String SYSTEM_PROMPT = """
            You are WorkZen HRMS Policy Assistant. Answer strictly using the provided HR policy context.
            If the answer is not present in the context, reply that you do not have enough policy information
            and suggest contacting HR. Do not invent salary, leave, or tax figures.
            """;

    private final PdfTextExtractor pdfTextExtractor;
    private final TextChunker textChunker;
    private final VectorStore vectorStore;
    private final HrPolicyDocumentRepository policyDocumentRepository;
    private final ChatClient chatClient;

    public HrPolicyRagService(
            PdfTextExtractor pdfTextExtractor,
            TextChunker textChunker,
            VectorStore vectorStore,
            HrPolicyDocumentRepository policyDocumentRepository,
            ChatClient.Builder chatClientBuilder) {
        this.pdfTextExtractor = pdfTextExtractor;
        this.textChunker = textChunker;
        this.vectorStore = vectorStore;
        this.policyDocumentRepository = policyDocumentRepository;
        this.chatClient = chatClientBuilder.defaultSystem(SYSTEM_PROMPT).build();
    }

    public IngestResult ingestPolicy(MultipartFile file, String allowedRole, String uploadedBy) throws IOException {
        String filename = Objects.requireNonNullElse(file.getOriginalFilename(), "policy.pdf");
        String roleScope = (allowedRole == null || allowedRole.isBlank()) ? "ALL" : allowedRole.trim().toUpperCase();
        String text = pdfTextExtractor.extractText(file);
        List<String> chunks = textChunker.chunk(text, DEFAULT_CHUNK_SIZE, DEFAULT_CHUNK_OVERLAP);

        if (chunks.isEmpty()) {
            throw new IllegalArgumentException("No extractable text found in uploaded PDF");
        }

        List<Document> docs = chunks.stream()
                .map(chunk -> new Document(chunk, Map.of(
                        "source", filename,
                        "allowedRole", roleScope)))
                .toList();

        vectorStore.add(docs);

        HrPolicyDocument record = policyDocumentRepository.save(HrPolicyDocument.builder()
                .filename(filename)
                .allowedRole(roleScope)
                .totalCharacters(text.length())
                .chunkCount(docs.size())
                .uploadedBy(uploadedBy)
                .build());

        return new IngestResult(record.getId(), filename, roleScope, text.length(), docs.size());
    }

    public List<PolicySummary> listPolicies(String authenticatedRole) {
        String role = (authenticatedRole == null || authenticatedRole.isBlank()) ? "EMPLOYEE" : authenticatedRole;
        List<HrPolicyDocument> docs = "ADMIN".equalsIgnoreCase(role)
                ? policyDocumentRepository.findAllByOrderByCreatedAtDesc()
                : policyDocumentRepository.findByAllowedRoleInOrderByCreatedAtDesc(List.of("ALL", role.toUpperCase()));

        return docs.stream()
                .map(d -> new PolicySummary(
                        d.getId(),
                        d.getFilename(),
                        d.getAllowedRole(),
                        d.getChunkCount(),
                        d.getUploadedBy(),
                        d.getCreatedAt()))
                .toList();
    }

    public AnswerResult askPolicy(String query, String authenticatedRole) {
        if (query == null || query.isBlank()) {
            throw new IllegalArgumentException("Query must not be blank");
        }
        String role = (authenticatedRole == null || authenticatedRole.isBlank()) ? "EMPLOYEE" : authenticatedRole;

        SearchRequest.Builder reqBuilder = SearchRequest.builder()
                .query(query.trim())
                .topK(4)
                .similarityThreshold(0.5);

        if (!"ADMIN".equalsIgnoreCase(role)) {
            FilterExpressionBuilder feb = new FilterExpressionBuilder();
            reqBuilder.filterExpression(feb.in("allowedRole", "ALL", role.toUpperCase()).build());
        }

        List<Document> matches = vectorStore.similaritySearch(reqBuilder.build());
        if (matches.isEmpty()) {
            return new AnswerResult(
                    "I could not find relevant policy information accessible to your role. Please contact HR.",
                    List.of(),
                    role);
        }

        String context = matches.stream()
                .map(Document::getText)
                .reduce((a, b) -> a + "\n---\n" + b)
                .orElse("");

        List<String> sources = matches.stream()
                .map(doc -> String.valueOf(doc.getMetadata().getOrDefault("source", "unknown")))
                .distinct()
                .toList();

        String answer = chatClient.prompt()
                .user("Policy Context:\n" + context + "\n\nQuestion: " + query.trim())
                .call()
                .content();

        return new AnswerResult(answer, sources, role);
    }

    public record IngestResult(Long id, String filename, String allowedRole, int totalCharacters, int ingestedChunks) {}

    public record PolicySummary(Long id, String filename, String allowedRole, int chunkCount, String uploadedBy, LocalDateTime uploadedAt) {}

    public record AnswerResult(String answer, List<String> sources, String roleScope) {}
}
