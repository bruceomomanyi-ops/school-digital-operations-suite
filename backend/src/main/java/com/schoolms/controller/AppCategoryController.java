package com.schoolms.controller;

import com.schoolms.dto.AppCategory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/app-categories")
public class AppCategoryController {

    @GetMapping
    public List<AppCategory> list() {
        return List.of(
                new AppCategory("admissions", "Admissions", "Manage applications, interviews, enrollment and student IDs.", "/admissions", List.of(
                        "Online applications",
                        "Application tracking",
                        "Document verification",
                        "Admissions scheduling"
                )),
                new AppCategory("student-info", "Student Info", "Manage student profiles, guardians, medical and academic records.", "/student-info", List.of(
                        "Student profiles",
                        "Parent/guardian information",
                        "Medical records",
                        "Academic history"
                )),
                new AppCategory("attendance", "Attendance", "Track attendance with daily, biometric, QR, RFID and leave management.", "/attendance", List.of(
                        "Daily attendance",
                        "Biometric attendance",
                        "QR code attendance",
                        "Leave management"
                )),
                new AppCategory("learning", "Learning", "Course and lesson planning, notes, video lectures, assignments and progress.", "/learning", List.of(
                        "Course creation",
                        "Video lectures",
                        "Assignment distribution",
                        "Progress tracking"
                )),
                new AppCategory("exams", "Exams", "Manage scheduling, question banks, grading, results and transcripts.", "/exams", List.of(
                        "Exam scheduling",
                        "Online exams",
                        "Automatic marking",
                        "Result publishing"
                )),
                new AppCategory("finance", "Finance", "Handle fees, payments, payroll, procurement, budgeting and reporting.", "/finance", List.of(
                        "Fee invoicing",
                        "Online payments",
                        "Payroll",
                        "Expense tracking"
                )),
                new AppCategory("school-ops", "School Ops", "Library, transport, hostel, housing, security, events and inventory.", "/school-ops", List.of(
                        "Library management",
                        "Transport tracking",
                        "Hostel occupancy",
                        "Security logs"
                )),
                new AppCategory("engagement", "Engagement", "Parent, teacher, student portals, communication and discipline tracking.", "/engagement", List.of(
                        "Parent portal",
                        "Announcements",
                        "Behavior reports",
                        "Counseling records"
                )),
                new AppCategory("analytics", "Analytics", "Dashboards, performance reports, predictive analytics and compliance summaries.", "/analytics", List.of(
                        "Performance dashboards",
                        "Attendance analytics",
                        "Financial reports",
                        "Compliance reporting"
                ))
        );
    }
}
