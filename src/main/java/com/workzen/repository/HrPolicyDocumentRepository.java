package com.workzen.repository;

import java.util.Collection;
import java.util.List;

import com.workzen.entity.HrPolicyDocument;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HrPolicyDocumentRepository extends JpaRepository<HrPolicyDocument, Long> {

    List<HrPolicyDocument> findAllByOrderByCreatedAtDesc();

    List<HrPolicyDocument> findByAllowedRoleInOrderByCreatedAtDesc(Collection<String> allowedRoles);
}
