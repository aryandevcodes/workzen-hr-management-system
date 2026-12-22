package com.workzen.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "hr_policy_documents")
@Data
@EqualsAndHashCode(callSuper = false)
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HrPolicyDocument extends BaseEntity {

    @Column(nullable = false)
    private String filename;

    @Column(name = "allowed_role", nullable = false, length = 40)
    @Builder.Default
    private String allowedRole = "ALL";

    @Column(name = "total_characters", nullable = false)
    private Integer totalCharacters;

    @Column(name = "chunk_count", nullable = false)
    private Integer chunkCount;

    @Column(name = "uploaded_by")
    private String uploadedBy;
}
