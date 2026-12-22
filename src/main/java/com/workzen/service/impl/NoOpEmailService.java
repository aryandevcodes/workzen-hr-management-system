package com.workzen.service.impl;

import com.workzen.service.EmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Safe fallback implementation used when {@code spring.mail.enabled=false}
 * so the application boots cleanly in local/test environments without SMTP.
 */
@Service
@Slf4j
@ConditionalOnProperty(name = "spring.mail.enabled", havingValue = "false", matchIfMissing = true)
public class NoOpEmailService implements EmailService {

    @Override
    public void sendSimpleEmail(String to, String subject, String text) {
        log.info("[NoOpEmail] Would send simple email to={} subject={}", to, subject);
    }

    @Override
    public void sendHtmlEmail(String to, String subject, String htmlContent) {
        log.info("[NoOpEmail] Would send HTML email to={} subject={}", to, subject);
    }

    @Override
    public void sendEmailWithAttachment(String to, String subject, String text, String attachmentPath) {
        log.info("[NoOpEmail] Would send attachment email to={} subject={} attachment={}", to, subject, attachmentPath);
    }

    @Override
    public void sendWelcomeEmail(String to, String userName) {
        log.info("[NoOpEmail] Would send welcome email to={} user={}", to, userName);
    }

    @Override
    public void sendPasswordResetEmail(String to, String resetLink) {
        log.info("[NoOpEmail] Would send password reset email to={}", to);
    }

    @Override
    public void sendPayslipEmail(String to, String payslipPath, String monthYear) {
        log.info("[NoOpEmail] Would send payslip email to={} monthYear={}", to, monthYear);
    }

    @Override
    public void sendLeaveApprovalEmail(String to, String employeeName, String leaveType, String status) {
        log.info("[NoOpEmail] Would send leave {} email to={} type={}", status, to, leaveType);
    }

    @Override
    public void sendAttendanceReportEmail(String to, String employeeName, String reportData) {
        log.info("[NoOpEmail] Would send attendance report email to={}", to);
    }

    @Override
    public void sendWelcomeEmailWithCredentials(String to, String employeeName,
                                                String employeeCode, String defaultPassword,
                                                String resetPasswordLink) {
        log.info("[NoOpEmail] Would send onboarding credentials email to={} employeeCode={}", to, employeeCode);
    }

    @Override
    public void sendAccountActivationEmail(String to, String employeeCode, String firstName) {
        log.info("[NoOpEmail] Would send account activation email to={} employeeCode={}", to, employeeCode);
    }
}
